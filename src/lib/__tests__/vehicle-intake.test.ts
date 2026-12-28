import { describe, expect, it } from "vitest";
import { INTAKE_STEPS, intakeFileName, stepOfIntakeFile, vehicleIntakeProgress } from "@/lib/vehicle-intake";

describe("průvodce přebíráním vozu", () => {
  it("má šest základních fotek a povinný přepravní list", () => {
    const required = INTAKE_STEPS.filter((step) => step.required);
    expect(required).toHaveLength(7);
    expect(required.filter((step) => step.group === "Základní fotky")).toHaveLength(6);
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

  it("převzetí je hotové až se všemi povinnými fotkami", () => {
    const required = INTAKE_STEPS.filter((step) => step.required).map((step) => intakeFileName(step));
    expect(vehicleIntakeProgress(required).status).toBe("hotovo");
    expect(vehicleIntakeProgress(required.slice(0, -1))).toMatchObject({ status: "rozpracovano", requiredDone: 6, requiredTotal: 7 });
  });

  it("samotné poškození povinnou fotku nenahradí", () => {
    expect(vehicleIntakeProgress(["07_poskozeni_20261228-103000123.jpg"])).toMatchObject({ status: "rozpracovano", requiredDone: 0, count: 1 });
  });
});
