// Detects the real file type from its first bytes so uploads cannot
// claim a harmless MIME type while carrying different content.
export function detectFileMime(bytes: Uint8Array): string | null {
  const b = bytes;
  const at = (i: number, s: string) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && at(1, "PNG")) return "image/png";
  if (at(0, "GIF8")) return "image/gif";
  if (at(0, "RIFF") && at(8, "WEBP")) return "image/webp";
  if (at(0, "BM")) return "image/bmp";
  if (at(0, "%PDF-")) return "application/pdf";
  if (at(4, "ftyp") && /^(heic|heix|hevc|hevx|mif1|msf1|heif)$/.test(String.fromCharCode(...b.slice(8, 12))))
    return "image/heic";
  return null;
}

export function mimeMatchesContent(declared: string, bytes: Uint8Array): string | null {
  const real = detectFileMime(bytes);
  if (!real) return null;
  const d = declared.toLowerCase().replace("image/jpg", "image/jpeg").replace("image/heif", "image/heic");
  return d === real ? real : null;
}
