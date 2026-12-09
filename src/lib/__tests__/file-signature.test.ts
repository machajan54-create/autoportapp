import { describe, expect, it } from "vitest";
import { mimeMatchesContent } from "../file-signature";

describe("mimeMatchesContent", () => {
  it("accepts a real PDF declared as PDF", () => {
    expect(mimeMatchesContent("application/pdf", new TextEncoder().encode("%PDF-1.7 ..."))).toBe("application/pdf");
  });
  it("rejects HTML declared as an image", () => {
    expect(mimeMatchesContent("image/png", new TextEncoder().encode("<html><script>"))).toBeNull();
  });
  it("rejects a JPEG declared as PDF", () => {
    expect(mimeMatchesContent("application/pdf", new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBeNull();
  });
});
