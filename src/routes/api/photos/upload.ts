import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authPhotosRequest, loadPhotoSet, syncPhotoSet, uploadStepPhoto } from "@/lib/photos.server";
import { stepByKey } from "@/lib/photos";

const MAX_BYTES = 12 * 1024 * 1024;
const query = z.object({ set: z.string().uuid(), step: z.string().max(60) });

export const Route = createFileRoute("/api/photos/upload")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authPhotosRequest(request);
        if (auth instanceof Response) return auth;
        const params = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
        const step = params.success ? stepByKey(params.data.step) : undefined;
        if (!params.success || !step) return Response.json({ error: "Neplatný požadavek." }, { status: 400 });
        if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return Response.json({ error: "Fotka je příliš velká." }, { status: 413 });
        const bytes = await request.arrayBuffer();
        const head = new Uint8Array(bytes.slice(0, 3));
        if (bytes.byteLength > MAX_BYTES) return Response.json({ error: "Fotka je příliš velká." }, { status: 413 });
        if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) return Response.json({ error: "Soubor není fotka ve formátu JPEG." }, { status: 400 });
        try {
          const set = await loadPhotoSet(auth.supabase, params.data.set);
          if (!set) return Response.json({ error: "Focení nebylo nalezeno." }, { status: 404 });
          const uploadedId = await uploadStepPhoto(set.drive_folder_id, step, bytes);
          const synced = await syncPhotoSet(auth.supabase, set);
          return Response.json({ uploadedId, ...synced }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("[photos-upload]", error);
          return Response.json({ error: error instanceof Error ? error.message : "Fotku se nepodařilo nahrát." }, { status: 502 });
        }
      },
    },
  },
});
