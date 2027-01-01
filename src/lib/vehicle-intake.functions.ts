import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { authorNames } from "@/lib/author-names.server";
import { driveJson } from "@/lib/drive.server";
import { ensureVinFolder, getDriveFolder, loadVehicleIntake, moveIntakePhotoToStep, syncVehicleIntake, trashFile, listFolderPhotos } from "@/lib/vehicle-intake.server";
import { readIntakeVinFromImage } from "@/lib/vehicle-intake-vin.server";
import { modelInput, stepByKey, vinInput } from "@/lib/vehicle-intake";

type Ctx = { supabase: SupabaseClient<Database>; userId: string };

async function requireVehicleIntake(context: Ctx) {
  const { data, error } = await context.supabase.rpc("can_use_vehicle_intake");
  if (error || !data) throw new Error("Nemáte přístup k modulu Přebírání vozů.");
}
async function isAdmin(context: Ctx) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  return !!data;
}
async function requireAdmin(context: Ctx) {
  if (!(await isAdmin(context))) throw new Error("Tohle může udělat jen administrátor.");
}
async function requireSet(context: Ctx, id: string) {
  const set = await loadVehicleIntake(context.supabase, id);
  if (!set) throw new Error("Převzetí nebylo nalezeno.");
  return set;
}

export const listVehicleIntakes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireVehicleIntake(context);
    const [sets, settings, admin] = await Promise.all([
      context.supabase.from("vehicle_intakes")
        .select("id,vin,model,status,photo_count,created_at,created_by")
        .order("created_at", { ascending: false }).order("id").limit(500),
      context.supabase.from("vehicle_intake_settings").select("root_folder_id,root_folder_name").maybeSingle(),
      isAdmin(context),
    ]);
    if (sets.error) throw new Error("Seznam převzetí se nepodařilo načíst.");
    const authors = await authorNames((sets.data ?? []).map((set) => set.created_by));
    return {
      isAdmin: admin,
      rootFolderName: settings.data?.root_folder_id ? (settings.data.root_folder_name ?? "Vybraná složka") : null,
      sets: (sets.data ?? []).map(({ created_by, ...set }) => ({ ...set, author: (created_by && authors.get(created_by)) || "Neznámý" })),
    };
  });

export const createVehicleIntake = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ vin: vinInput, model: modelInput }).parse(input))
  .handler(async ({ context, data }) => {
    await requireVehicleIntake(context);
    const existing = await context.supabase.from("vehicle_intakes").select("id").eq("vin", data.vin).maybeSingle();
    if (existing.data) return { id: existing.data.id, existing: true };
    const { data: settings } = await context.supabase.from("vehicle_intake_settings").select("root_folder_id").maybeSingle();
    if (!settings?.root_folder_id) throw new Error("Administrátor zatím nevybral složku na Google Disku, kam se má fotit.");
    const folderId = await ensureVinFolder(settings.root_folder_id, data.vin, data.model);
    const inserted = await context.supabase.from("vehicle_intakes")
      .insert({ vin: data.vin, model: data.model || null, drive_folder_id: folderId, created_by: context.userId })
      .select("id").maybeSingle();
    if (inserted.data) return { id: inserted.data.id, existing: false };
    const again = await context.supabase.from("vehicle_intakes").select("id").eq("vin", data.vin).maybeSingle();
    if (again.data) return { id: again.data.id, existing: true };
    throw new Error("Převzetí se nepodařilo založit.");
  });

export const getVehicleIntake = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await requireVehicleIntake(context);
    const set = await loadVehicleIntake(context.supabase, data.id);
    if (!set) return { set: null, files: [], isAdmin: false };
    const [{ files, status }, admin] = await Promise.all([syncVehicleIntake(context.supabase, set), isAdmin(context)]);
    return { set: { id: set.id, vin: set.vin, model: set.model, folderId: set.drive_folder_id, status }, files, isAdmin: admin };
  });

export const deleteIntakePhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ setId: z.string().uuid(), fileId: z.string().min(5).max(200) }).parse(input))
  .handler(async ({ context, data }) => {
    await requireVehicleIntake(context);
    const set = await requireSet(context, data.setId);
    const files = await listFolderPhotos(set.drive_folder_id);
    if (!files.some((file) => file.id === data.fileId)) throw new Error("Fotka ve složce vozu není.");
    await trashFile(data.fileId);
    return syncVehicleIntake(context.supabase, set);
  });

export const moveIntakePhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ setId: z.string().uuid(), fileId: z.string().min(5).max(200), step: z.string().max(60) }).parse(input))
  .handler(async ({ context, data }) => {
    await requireVehicleIntake(context);
    const step = stepByKey(data.step);
    if (!step) throw new Error("Neznámý krok převzetí.");
    const set = await requireSet(context, data.setId);
    await moveIntakePhotoToStep(set.drive_folder_id, data.fileId, step);
    return syncVehicleIntake(context.supabase, set);
  });

export const deleteVehicleIntake = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await requireAdmin(context);
    const { data: row, error } = await context.supabase.from("vehicle_intakes").delete().eq("id", data.id).select("id").maybeSingle();
    if (error || !row) throw new Error("Převzetí se nepodařilo smazat.");
    return { id: row.id };
  });

export const listIntakeRootFolders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ query: z.string().max(80).optional() }).parse(input ?? {}))
  .handler(async ({ context, data }) => {
    await requireAdmin(context);
    const parts = ["mimeType='application/vnd.google-apps.folder'", "trashed=false"];
    if (data.query) parts.push(`name contains '${data.query.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`);
    const res = await driveJson<{ files?: { id: string; name: string }[] }>(
      `/drive/v3/files?q=${encodeURIComponent(parts.join(" and "))}&fields=files(id,name)&pageSize=50&orderBy=name`,
    );
    return { folders: res.files ?? [] };
  });

export const saveIntakeRoot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ folderId: z.string().min(5).max(200).optional(), newName: z.string().trim().min(1).max(80).optional() })
    .refine((value) => !!value.folderId !== !!value.newName, "Vyberte složku, nebo zadejte název nové.").parse(input))
  .handler(async ({ context, data }) => {
    await requireAdmin(context);
    const folder = data.folderId
      ? await getDriveFolder(data.folderId)
      : await driveJson<{ id: string; name: string }>("/drive/v3/files?fields=id,name", {
          method: "POST", body: JSON.stringify({ name: data.newName, mimeType: "application/vnd.google-apps.folder" }),
        });
    if (!folder) throw new Error("Složku se na Google Disku nepodařilo najít.");
    const { data: row, error } = await context.supabase.from("vehicle_intake_settings")
      .update({ root_folder_id: folder.id, root_folder_name: folder.name, updated_at: new Date().toISOString() })
      .eq("singleton", true).select("singleton").maybeSingle();
    if (error || !row) throw new Error("Nastavení se nepodařilo uložit.");
    return { name: folder.name };
  });

export const readIntakeVin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ image: z.string().startsWith("data:image/jpeg;base64,").max(3_000_000, "Fotka je příliš velká.") }).parse(input))
  .handler(async ({ context, data }) => {
    await requireVehicleIntake(context);
    return readIntakeVinFromImage(data.image);
  });
