import { describe, expect, it } from "vitest";
import { reconcileTvSlides } from "../tv-slide-refresh";
import type { TvSlide } from "@/components/tv/SlideRenderer";

const now = 1_800_000_000_000;
function url(path: string, expiry: number, signature: string) {
  const payload = btoa(JSON.stringify({ exp: expiry / 1000 }));
  return `https://media.example/storage/v1/object/sign/slides/${path}?token=header.${payload}.${signature}`;
}
function slide(media: string): TvSlide {
  return { id: "video", kind: "video", type: "news", title: null, subtitle: null,
    body: null, image_url: media, payload: { storage_path: media }, duration_sec: 120,
    transition: "fade", weight: 1, sort_order: 0, active: true, valid_from: null, valid_to: null };
}

describe("TV media refresh", () => {
  it("keeps a two-minute video's source and timeout across the one-minute refresh", () => {
    const previous = [slide(url("clip.mp4", now + 6 * 3600_000, "old"))];
    const incoming = [slide(url("clip.mp4", now + 6 * 3600_000 + 60_000, "new"))];
    const result = reconcileTvSlides(previous, incoming, now + 60_000);
    expect(result).toBe(previous);
    expect(result[0]?.payload.storage_path).toBe(previous[0]?.payload.storage_path);
    expect(result[0]?.image_url).toBe(previous[0]?.image_url);
  });
  it("applies a replacement media file", () => {
    const incoming = [slide(url("replacement.mp4", now + 3600_000, "new"))];
    expect(reconcileTvSlides([slide(url("clip.mp4", now + 3600_000, "old"))], incoming, now)).toEqual(incoming);
  });
  it("renews a signature before it expires", () => {
    const incoming = [slide(url("clip.mp4", now + 6 * 3600_000, "new"))];
    expect(reconcileTvSlides([slide(url("clip.mp4", now + 4 * 60_000, "old"))], incoming, now)).toEqual(incoming);
  });
  it("still applies edited slide settings and removed slides", () => {
    const previous = [slide(url("clip.mp4", now + 3600_000, "old"))];
    const incoming = [{ ...slide(url("clip.mp4", now + 3600_000, "new")), duration_sec: 180 }];
    expect(reconcileTvSlides(previous, incoming, now)[0]?.duration_sec).toBe(180);
    expect(reconcileTvSlides(previous, [], now)).toEqual([]);
  });
  it("does not retain changed external URLs or unreadable signatures", () => {
    const incoming = [slide("https://media.example/clip.mp4?v=2")];
    expect(reconcileTvSlides([slide("https://media.example/clip.mp4?v=1")], incoming, now)).toEqual(incoming);
    const renewed = [slide(url("clip.mp4", now + 3600_000, "new"))];
    expect(reconcileTvSlides([slide("https://media.example/storage/v1/object/sign/slides/clip.mp4?token=bad")], renewed, now)).toEqual(renewed);
  });
});