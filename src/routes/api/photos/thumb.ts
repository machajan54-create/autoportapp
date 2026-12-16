import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authPhotosRequest, fetchPhotoPreview, loadPhotoSet } from "@/lib/photos.server";

const query = z.object({ set: z.string().uuid(), file: z.string().min(5).max(200), size: z.enum(["400", "1600"]) });

export const Route = createFileRoute("/api/photos/thumb")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authPhotosRequest(request);
        if (auth instanceof Response) return auth;
        const params = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
        if (!params.success) return new Response("Neplatný požadavek.", { status: 400 });
        try {
          const set = await loadPhotoSet(auth.supabase, params.data.set);
          const preview = set ? await fetchPhotoPreview(set.drive_folder_id, params.data.file, Number(params.data.size)) : null;
          if (!preview) return new Response("Náhled nebyl nalezen.", { status: 404 });
          return new Response(preview.body, {
            headers: { "Content-Type": preview.headers.get("content-type") ?? "image/jpeg", "Cache-Control": "private, max-age=600" },
          });
        } catch (error) {
          console.error("[photos-thumb]", error);
          return new Response("Náhled se nepodařilo načíst.", { status: 502 });
        }
      },
    },
  },
});
