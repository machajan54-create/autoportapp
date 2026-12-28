import { z } from "zod";

export type IntakeGroup = "Základní fotky" | "Stav vozu" | "Doklady";
export type IntakeStep = {
  key: string;
  prefix: string;
  title: string;
  tip: string;
  group: IntakeGroup;
  required: boolean;
  /** Krok, ke kterému lze přidat libovolný počet fotek. */
  multi: boolean;
  /** Kde stát vůči vozu: 0 = před vozem, po směru hodin při pohledu shora. */
  angle?: number;
};

/** Jediný katalog kroků: používá ho průvodce, třídění i názvy souborů na Disku. */
export const INTAKE_STEPS: IntakeStep[] = [
  { key: "predni-tri-ctvrte", prefix: "01", group: "Základní fotky", required: true, multi: false, angle: 315, title: "Přední tříčtvrteční pohled", tip: "Postavte se šikmo před levý přední roh. Celé auto musí být v záběru, včetně kol a střechy." },
  { key: "zadni-tri-ctvrte", prefix: "02", group: "Základní fotky", required: true, multi: false, angle: 225, title: "Zadní tříčtvrteční pohled", tip: "Postavte se šikmo za levý zadní roh. Na fotce musí být vidět záď i celý levý bok." },
  { key: "levy-bok", prefix: "03", group: "Základní fotky", required: true, multi: false, angle: 270, title: "Levý bok", tip: "Foťte kolmo na vůz z dostatečné vzdálenosti, aby byl vidět celý bok od předního po zadní nárazník." },
  { key: "pravy-bok", prefix: "04", group: "Základní fotky", required: true, multi: false, angle: 90, title: "Pravý bok", tip: "Stejným způsobem vyfoťte pravý bok. Díky tomu půjde porovnat stav obou stran vozu." },
  { key: "interier", prefix: "05", group: "Základní fotky", required: true, multi: false, title: "Interiér a palubní deska", tip: "Od otevřených dveří řidiče vyfoťte volant, palubní desku, středový panel a přední sedadla." },
  { key: "tachometr", prefix: "06", group: "Základní fotky", required: true, multi: false, title: "Stav kilometrů", tip: "Zapněte zapalování a vyfoťte přístroje tak, aby byl počet kilometrů ostrý a dobře čitelný." },
  { key: "poskozeni", prefix: "07", group: "Stav vozu", required: false, multi: true, title: "Poškození vozu", tip: "Každé poškození vyfoťte zblízka i s okolím, aby bylo poznat, kde na voze je. Přidejte tolik fotek, kolik je potřeba." },
  { key: "prepravni-list", prefix: "08", group: "Doklady", required: true, multi: true, title: "Přepravní list", tip: "Vyfoťte celý list na rovném podkladu, bez odlesků a s čitelným textem. U více stran přidejte další fotky." },
];

export const INTAKE_GROUPS: IntakeGroup[] = ["Základní fotky", "Stav vozu", "Doklady"];
export const GENERAL_TIPS = "Foťte na šířku, ostře a ne proti slunci. Před odjezdem přepravce zkontrolujte, že jsou všechny povinné fotky čitelné.";

export type DrivePhoto = { id: string; name: string; createdTime: string };
export type VehicleIntakeStatus = "rozpracovano" | "hotovo";

export function stepByKey(key: string): IntakeStep | undefined {
  return INTAKE_STEPS.find((step) => step.key === key);
}

const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/;

/** Sjednotí ručně zadaný VIN: velká písmena, bez mezer a pomlček. */
export function normalizeVin(input: string): string {
  return input.toUpperCase().replace(/[\s\-.]/g, "");
}

/** Vrátí českou chybu, nebo null, když je VIN v pořádku. */
export function vinError(vin: string): string | null {
  if (!vin) return "Zadejte VIN.";
  if (/[IOQ]/.test(vin)) return "VIN nikdy neobsahuje písmena I, O a Q. Zkontrolujte, jestli nejde o číslice 1 a 0.";
  if (vin.length !== 17) return `VIN má mít 17 znaků, zadaný má ${vin.length}.`;
  if (!VIN_PATTERN.test(vin)) return "VIN smí obsahovat jen písmena a číslice.";
  return null;
}

export const vinInput = z.string().transform(normalizeVin).refine((vin) => vinError(vin) === null, { message: "VIN má mít 17 znaků bez písmen I, O a Q." });
export const modelInput = z.string().trim().max(80, "Model může mít nejvýše 80 znaků.").optional();

/** Najde VIN v textu přečteném z fotky a opraví písmena, která se ve VIN nevyskytují. */
export function extractVin(text: string): string | null {
  const cleaned = text.toUpperCase().replace(/[IÍ]/g, "1").replace(/[OQÓ]/g, "0");
  const compact = cleaned.replace(/[\s\-.]/g, "");
  if (VIN_PATTERN.test(compact)) return compact;
  for (const candidate of cleaned.match(/[A-Z0-9][A-Z0-9 \-]{15,22}[A-Z0-9]/g) ?? []) {
    const vin = candidate.replace(/[\s\-]/g, "");
    if (VIN_PATTERN.test(vin)) return vin;
  }
  return compact.match(/[A-HJ-NPR-Z0-9]{17}/)?.[0] ?? null;
}

/** Název složky vozu na Disku. */
export function folderName(vin: string, model?: string | null): string {
  const clean = (model ?? "").replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim();
  return clean ? `${vin} – ${clean}` : vin;
}

function stamp(date: Date): string {
  return date.toISOString().replace(/[-:TZ.]/g, "").replace(/^(\d{8})(\d{9})$/, "$1-$2");
}

/** Název souboru na Disku: díky pořadovému číslu je složka seřazená i mimo aplikaci. */
export function intakeFileName(step: IntakeStep, at: Date = new Date()): string {
  return step.multi ? `${step.prefix}_${step.key}_${stamp(at)}.jpg` : `${step.prefix}_${step.key}.jpg`;
}

/** Podle názvu souboru pozná krok; null znamená nezařazenou fotku. */
export function stepOfIntakeFile(name: string): IntakeStep | null {
  const match = /^(\d{2})_([a-z0-9-]+?)(?:_[0-9-]+)?\.jpe?g$/i.exec(name);
  if (!match) return null;
  const step = INTAKE_STEPS.find((item) => item.prefix === match[1] && item.key === match[2]?.toLowerCase());
  return step ?? null;
}

export function groupIntakePhotos(files: DrivePhoto[]): { byStep: Record<string, DrivePhoto[]>; unsorted: DrivePhoto[] } {
  const byStep: Record<string, DrivePhoto[]> = {};
  const unsorted: DrivePhoto[] = [];
  for (const file of files) {
    const step = stepOfIntakeFile(file.name);
    if (step) (byStep[step.key] ??= []).push(file);
    else unsorted.push(file);
  }
  return { byStep, unsorted };
}

/** Převzetí je hotové, když má každý povinný krok aspoň jednu fotku. */
export function vehicleIntakeProgress(fileNames: string[]): { status: VehicleIntakeStatus; requiredDone: number; requiredTotal: number; missing: IntakeStep[]; count: number } {
  const present = new Set(fileNames.map((name) => stepOfIntakeFile(name)?.key));
  const required = INTAKE_STEPS.filter((step) => step.required);
  const missing = required.filter((step) => !present.has(step.key));
  return { status: missing.length ? "rozpracovano" : "hotovo", requiredDone: required.length - missing.length, requiredTotal: required.length, missing, count: fileNames.length };
}
