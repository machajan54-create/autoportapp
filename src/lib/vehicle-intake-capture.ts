import { supabase } from "@/integrations/supabase/client";
import type { DrivePhoto, VehicleIntakeStatus } from "@/lib/vehicle-intake";

/** Zmenší fotku z telefonu na JPEG, aby se nahrávala rychle i na mobilních datech. */
export async function toJpeg(file: File, maxSide: number, quality: number): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Fotku se nepodařilo otevřít. Vyfoťte ji prosím znovu."));
      el.src = url;
    });
    const scale = Math.min(maxSide / Math.max(img.width, img.height), 1);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Fotku se nepodařilo zpracovat.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) throw new Error("Fotku se nepodařilo zpracovat.");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Fotku se nepodařilo načíst."));
    reader.readAsDataURL(blob);
  });
}

async function authHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Přihlášení vypršelo. Přihlaste se prosím znovu.");
  return { Authorization: `Bearer ${token}` };
}

export async function uploadIntakePhoto(setId: string, step: string, blob: Blob): Promise<{ uploadedId: string; files: DrivePhoto[]; status: VehicleIntakeStatus }> {
  const res = await fetch(`/api/vehicle-intake/upload?set=${encodeURIComponent(setId)}&step=${encodeURIComponent(step)}`, {
    method: "POST",
    headers: { ...(await authHeader()), "Content-Type": "image/jpeg" },
    body: blob,
  });
  const body = (await res.json().catch(() => null)) as { error?: string; uploadedId?: string; files?: DrivePhoto[]; status?: VehicleIntakeStatus } | null;
  if (!res.ok || !body?.uploadedId || !body.files || !body.status) throw new Error(body?.error ?? "Fotku se nepodařilo nahrát. Zkontrolujte připojení a zkuste to znovu.");
  return { uploadedId: body.uploadedId, files: body.files, status: body.status };
}

export async function fetchIntakePreviewUrl(setId: string, fileId: string, size: 400 | 1600): Promise<string> {
  const res = await fetch(`/api/vehicle-intake/thumb?set=${encodeURIComponent(setId)}&file=${encodeURIComponent(fileId)}&size=${size}`, { headers: await authHeader() });
  if (!res.ok) throw new Error("Náhled se nepodařilo načíst.");
  return URL.createObjectURL(await res.blob());
}
