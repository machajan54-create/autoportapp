import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { driveJson, driveRequest } from "@/lib/drive.server";
import { EXTRA_STEP_KEY, folderName, photoFileName, photoSetProgress, stepByKey, stepOfFile, type DrivePhoto, type PhotoStep } from "@/lib/photos";

type Db = SupabaseClient<Database>;
const FOLDER_MIME = "application/vnd.google-apps.folder";

/** Ověří přihlášení a přístup k modulu Fotky u serverové routy. */
export async function authPhotosRequest(request: Request): Promise<{ supabase: Db; userId: string } | Response> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!url || !key || !token) return Response.json({ error: "Přihlaste se prosím znovu." }, { status: 401 });
  const supabase = createClient<Database>(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims?.sub) return Response.json({ error: "Přihlaste se prosím znovu." }, { status: 401 });
  const { data: allowed } = await supabase.rpc("can_use_photos");
  if (!allowed) return Response.json({ error: "Nemáte přístup k modulu Fotky." }, { status: 403 });
  return { supabase, userId: data.claims.sub };
}

export async function loadPhotoSet(supabase: Db, id: string) {
  const { data, error } = await supabase.from("photo_sets")
    .select("id,vin,model,drive_folder_id,status,photo_count,created_by,created_at")
    .eq("id", id).maybeSingle();
  if (error) throw new Error("Focení se nepodařilo načíst.");
  return data;
}

export async function listFolderPhotos(folderId: string): Promise<DrivePhoto[]> {
  const q = encodeURIComponent(`'${folderId}' in parents and trashed=false and mimeType contains 'image/'`);
  const res = await driveJson<{ files?: DrivePhoto[] }>(`/drive/v3/files?q=${q}&fields=files(id,name,createdTime)&pageSize=500&orderBy=name`);
  return res.files ?? [];
}

/** Uloží do záznamu stav a počet fotek podle skutečného obsahu složky. */
export async function syncPhotoSet(supabase: Db, set: { id: string; drive_folder_id: string; status: string; photo_count: number }) {
  const files = await listFolderPhotos(set.drive_folder_id);
  const progress = photoSetProgress(files.map((file) => file.name));
  if (progress.status !== set.status || progress.count !== set.photo_count) {
    await supabase.from("photo_sets").update({ status: progress.status, photo_count: progress.count, updated_at: new Date().toISOString() }).eq("id", set.id);
  }
  return { files, status: progress.status };
}

export async function ensureVinFolder(rootId: string, vin: string, model?: string | null): Promise<string> {
  const q = encodeURIComponent(`'${rootId}' in parents and trashed=false and mimeType='${FOLDER_MIME}' and name contains '${vin}'`);
  const found = await driveJson<{ files?: { id: string; name: string }[] }>(`/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=20`);
  const existing = found.files?.find((folder) => folder.name.startsWith(vin));
  if (existing) return existing.id;
  const created = await driveJson<{ id: string }>("/drive/v3/files?fields=id", {
    method: "POST",
    body: JSON.stringify({ name: folderName(vin, model), mimeType: FOLDER_MIME, parents: [rootId] }),
  });
  return created.id;
}

export async function getDriveFolder(id: string): Promise<{ id: string; name: string } | null> {
  const res = await driveRequest(`/drive/v3/files/${encodeURIComponent(id)}?fields=id,name,mimeType,trashed`);
  if (!res.ok) return null;
  const file = (await res.json()) as { id: string; name: string; mimeType: string; trashed?: boolean };
  return file.mimeType === FOLDER_MIME && !file.trashed ? { id: file.id, name: file.name } : null;
}

async function renameFile(id: string, name: string) {
  await driveJson(`/drive/v3/files/${encodeURIComponent(id)}?fields=id`, { method: "PATCH", body: JSON.stringify({ name }) });
}

/** Fotku přesune do koše Google Disku, odkud ji lze 30 dní obnovit. */
export async function trashFile(id: string) {
  await driveJson(`/drive/v3/files/${encodeURIComponent(id)}?fields=id`, { method: "PATCH", body: JSON.stringify({ trashed: true }) });
}

export async function uploadStepPhoto(folderId: string, step: PhotoStep, bytes: ArrayBuffer): Promise<string> {
  const before = await listFolderPhotos(folderId);
  const boundary = `fotky${Date.now()}`;
  const meta = JSON.stringify({ name: photoFileName(step), parents: [folderId] });
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: image/jpeg\r\n\r\n`,
    bytes,
    `\r\n--${boundary}--`,
  ]);
  const created = await driveJson<{ id: string }>("/upload/drive/v3/files?uploadType=multipart&fields=id", {
    method: "POST",
    headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
    body,
  });
  // Přefocení: původní fotka kroku jde do koše až po úspěšném nahrání nové.
  if (!step.multi) {
    for (const old of before) if (stepOfFile(old.name)?.key === step.key) await trashFile(old.id);
  }
  return created.id;
}

/** Přiřadí fotku jinému kroku; fotka, která v cíli už byla, se přesune mezi další fotky. */
export async function movePhotoToStep(folderId: string, fileId: string, step: PhotoStep) {
  const files = await listFolderPhotos(folderId);
  if (!files.some((file) => file.id === fileId)) throw new Error("Fotka ve složce vozu není.");
  if (!step.multi) {
    const extra = stepByKey(EXTRA_STEP_KEY);
    let n = 0;
    for (const occupant of files) {
      if (occupant.id === fileId || stepOfFile(occupant.name)?.key !== step.key || !extra) continue;
      await renameFile(occupant.id, photoFileName(extra, new Date(Date.now() + n++)));
    }
  }
  await renameFile(fileId, photoFileName(step));
}

/** Vrátí náhled fotky; ověří, že soubor leží ve složce daného vozu. */
export async function fetchPhotoPreview(folderId: string, fileId: string, size: number): Promise<Response | null> {
  const metaRes = await driveRequest(`/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,parents,trashed,thumbnailLink`);
  if (!metaRes.ok) return null;
  const meta = (await metaRes.json()) as { parents?: string[]; trashed?: boolean; thumbnailLink?: string };
  if (meta.trashed || !meta.parents?.includes(folderId)) return null;
  if (meta.thumbnailLink) {
    const thumb = await fetch(meta.thumbnailLink.replace(/=s\d+$/, `=s${size}`));
    if (thumb.ok) return thumb;
  }
  const full = await driveRequest(`/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`);
  return full.ok ? full : null;
}
