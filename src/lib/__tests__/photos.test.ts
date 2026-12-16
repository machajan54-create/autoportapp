import { describe, expect, it } from "vitest";
import { PHOTO_STEPS, extractVin, folderName, normalizeVin, photoFileName, photoSetProgress, stepByKey, stepOfFile, vinError } from "@/lib/photos";

describe("VIN", () => {
  it("přijme 17 znaků a sjednotí zápis", () => {
    expect(normalizeVin("vf7 ycbnfc-12u34567")).toBe("VF7YCBNFC12U34567");
    expect(vinError("VF7YCBNFC12U34567")).toBeNull();
  });
  it("odmítne špatnou délku a písmena I, O, Q", () => {
    expect(vinError("VF7YCBNFC12U3456")).toContain("17 znaků");
    expect(vinError("VF7YCBNFC12U3456O")).toContain("I, O a Q");
    expect(vinError("")).toBe("Zadejte VIN.");
  });
  it("najde VIN v textu z fotky a opraví zaměněné O a I", () => {
    expect(extractVin("VIN: VF7YCBNFC12U34567")).toBe("VF7YCBNFC12U34567");
    expect(extractVin("VF7 YCBNFC 12U3456O")).toBe("VF7YCBNFC12U34560");
    expect(extractVin("NENALEZENO")).toBeNull();
  });
});

describe("názvy souborů", () => {
  it("každý krok se z názvu souboru pozná zpět", () => {
    for (const step of PHOTO_STEPS) expect(stepOfFile(photoFileName(step, new Date("2026-12-16T14:22:33.123Z")))?.key).toBe(step.key);
  });
  it("pořadové číslo drží složku seřazenou a vady mají vlastní název", () => {
    expect(photoFileName(stepByKey("predek")!)).toBe("02_predek.jpg");
    expect(photoFileName(stepByKey("vada")!, new Date("2026-12-16T14:22:33.123Z"))).toBe("20_vada_20261216-142233123.jpg");
  });
  it("přejmenovaná fotka je nezařazená", () => {
    expect(stepOfFile("IMG_1234.jpg")).toBeNull();
    expect(stepOfFile("02_neco-jineho.jpg")).toBeNull();
  });
  it("složka se jmenuje podle VIN a modelu", () => {
    expect(folderName("VF7YCBNFC12U34567", " C5 Aircross ")).toBe("VF7YCBNFC12U34567 – C5 Aircross");
    expect(folderName("VF7YCBNFC12U34567", "")).toBe("VF7YCBNFC12U34567");
  });
});

describe("stav focení", () => {
  const required = PHOTO_STEPS.filter((step) => step.required).map((step) => photoFileName(step));
  it("hotovo je až se všemi povinnými fotkami", () => {
    expect(required).toHaveLength(12);
    expect(photoSetProgress(required).status).toBe("hotovo");
    const progress = photoSetProgress(required.slice(1));
    expect(progress.status).toBe("rozfoceno");
    expect(progress.missing.map((step) => step.key)).toEqual(["predni-tri-ctvrte-ridic"]);
  });
  it("nepovinné a nezařazené fotky povinný krok nenahradí", () => {
    expect(photoSetProgress(["08_kolo.jpg", "IMG_1.jpg"])).toMatchObject({ status: "rozfoceno", requiredDone: 0, count: 2 });
  });
});
