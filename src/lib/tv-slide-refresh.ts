import type { TvSlide } from "@/components/tv/SlideRenderer";

// Keep an already loaded private asset while its signature is still usable.
// Only storage signatures may change without changing the media identity.
function retainMediaUrl(previous: unknown, next: unknown, now: number): unknown {
  if (typeof previous !== "string" || typeof next !== "string") return next;
  try {
    const oldUrl = new URL(previous);
    const newUrl = new URL(next);
    if (
      oldUrl.origin !== newUrl.origin || oldUrl.pathname !== newUrl.pathname ||
      !oldUrl.pathname.includes("/storage/v1/object/sign/")
    ) return next;
    const oldParams = new URLSearchParams(oldUrl.search);
    const newParams = new URLSearchParams(newUrl.search);
    const token = oldParams.get("token");
    oldParams.delete("token");
    newParams.delete("token");
    if (!token || oldParams.toString() !== newParams.toString()) return next;
    const encoded = token.split(".")[1];
    if (!encoded) return next;
    const payload = JSON.parse(atob(encoded.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" && payload.exp * 1000 > now + 5 * 60_000
      ? previous : next;
  } catch {
    return next;
  }
}

export function reconcileTvSlides(previous: TvSlide[], incoming: TvSlide[], now = Date.now()): TvSlide[] {
  const byId = new Map(previous.map((slide) => [slide.id, slide]));
  const merged = incoming.map((slide) => {
    const old = byId.get(slide.id);
    if (!old || old.kind !== slide.kind) return slide;
    const payload = { ...slide.payload };
    if ("storage_path" in payload) {
      payload.storage_path = retainMediaUrl(old.payload.storage_path, payload.storage_path, now);
    }
    const result = {
      ...slide,
      image_url: retainMediaUrl(old.image_url, slide.image_url, now) as string | null,
      payload,
    };
    return JSON.stringify(old) === JSON.stringify(result) ? old : result;
  });
  // Unchanged polling must not reset the slide's advance timeout either.
  return merged.length === previous.length && merged.every((slide, i) => slide === previous[i])
    ? previous : merged;
}