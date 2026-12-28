import { describe, expect, it } from "vitest";
import { INTAKE_STEPS, intakeFileName, stepOfIntakeFile, vehicleIntakeProgress } from "@/lib/vehicle-intake";

describe("průvodce přebíráním vozu", () => {
  it("má osm povinných pohledů na celé auto a povinný přepravní list", () => {
    const required = INTAKE_STEPS.filter((step) => step.required);
    const exterior = INTAKE_STEPS.filter((step) => step.group === "Exteriér – celé auto");
    expect(required).toHaveLength(11);
    expect(exterior).toHaveLength(8);
    expect(exterior.every((step) => step.required)).toBe(true);
    expect(required.at(-1)?.key).toBe("prepravni-list");
  });

  it("poškození je nepovinné a přepravní list umí více stran", () => {
    expect(INTAKE_STEPS.find((step) => step.key === "poskozeni")).toMatchObject({ required: false, multi: true });
    expect(INTAKE_STEPS.find((step) => step.key === "prepravni-list")).toMatchObject({ required: true, multi: true });
  });

  it("každý krok se z názvu souboru pozná zpět", () => {
    for (const step of INTAKE_STEPS) {
      expect(stepOfIntakeFile(intakeFileName(step, new Date("2026-12-28T10:30:00.123Z")))?.key).toBe(step.key);
    }
  });


  it("původní fotky zůstanou po doplnění pohledů ve správných krocích", () => {
    const legacy = [
      ["01_predni-tri-ctvrte.jpg", "predni-tri-ctvrte"],
      ["02_zadni-tri-ctvrte.jpg", "zadni-tri-ctvrte"],
      ["03_levy-bok.jpg", "levy-bok"],
      ["04_pravy-bok.jpg", "pravy-bok"],
      ["05_interier.jpg", "interier"],
      ["06_tachometr.jpg", "tachometr"],
      ["07_poskozeni_20261228-103000123.jpg", "poskozeni"],
      ["08_prepravni-list_20261228-103000123.jpg", "prepravni-list"],
    ];
    for (const [name, key] of legacy) expect(stepOfIntakeFile(name ?? "")?.key).toBe(key);
  });
  it("převzetí je hotové až se všemi povinnými fotkami", () => {
    const required = INTAKE_STEPS.filter((step) => step.required).map((step) => intakeFileName(step));
    expect(vehicleIntakeProgress(required).status).toBe("hotovo");
    expect(vehicleIntakeProgress(required.slice(0, -1))).toMatchObject({ status: "rozpracovano", requiredDone: 10, requiredTotal: 11 });
  });

  it("samotné poškození povinnou fotku nenahradí", () => {
    expect(vehicleIntakeProgress(["11_poskozeni_20261228-103000123.jpg"])).toMatchObject({ status: "rozpracovano", requiredDone: 0, count: 1 });
  });
});
