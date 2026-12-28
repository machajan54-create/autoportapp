import { z } from "zod";

export type IntakeGroup = "Exteriér – celé auto" | "Interiér" | "Stav vozu" | "Doklady";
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
  { key: "predek", prefix: "01", group: "Exteriér – celé auto", required: true, multi: false, angle: 0, title: "Předek zpříma", tip: "Postavte se před střed vozu a foťte z dostatečné vzdálenosti. Celé auto musí být v záběru, včetně nárazníku, kol a střechy." },
  { key: "predni-tri-ctvrte", prefix: "02", group: "Exteriér – celé auto", required: true, multi: false, angle: 315, title: "Přední levý roh", tip: "Postavte se šikmo před levý přední roh. Celé auto musí být v záběru, aby byly vidět předek, levý bok i případné poškození." },
  { key: "levy-bok", prefix: "03", group: "Exteriér – celé auto", required: true, multi: false, angle: 270, title: "Levý bok", tip: "Foťte kolmo na vůz z dostatečné vzdálenosti. Celý bok od nárazníku po nárazník, kola i střecha musí být v záběru." },
  { key: "zadni-tri-ctvrte", prefix: "04", group: "Exteriér – celé auto", required: true, multi: false, angle: 225, title: "Zadní levý roh", tip: "Postavte se šikmo za levý zadní roh. Celé auto musí být v záběru, aby byly vidět záď, levý bok i případné poškození." },
  { key: "zad", prefix: "05", group: "Exteriér – celé auto", required: true, multi: false, angle: 180, title: "Záď zpříma", tip: "Postavte se za střed vozu a foťte z dostatečné vzdálenosti. Celé auto musí být v záběru, včetně nárazníku, kol a střechy." },
  { key: "zadni-tri-ctvrte-pravy", prefix: "06", group: "Exteriér – celé auto", required: true, multi: false, angle: 135, title: "Zadní pravý roh", tip: "Postavte se šikmo za pravý zadní roh. Celé auto musí být v záběru, aby byly vidět záď, pravý bok i případné poškození." },
  { key: "pravy-bok", prefix: "07", group: "Exteriér – celé auto", required: true, multi: false, angle: 90, title: "Pravý bok", tip: "Foťte kolmo na vůz z dostatečné vzdálenosti. Celý bok od nárazníku po nárazník, kola i střecha musí být v záběru." },
  { key: "predni-tri-ctvrte-pravy", prefix: "08", group: "Exteriér – celé auto", required: true, multi: false, angle: 45, title: "Přední pravý roh", tip: "Postavte se šikmo před pravý přední roh. Celé auto musí být v záběru, aby byly vidět předek, pravý bok i případné poškození." },
  { key: "interier", prefix: "09", group: "Interiér", required: true, multi: false, title: "Interiér a palubní deska", tip: "Od otevřených dveří řidiče vyfoťte volant, palubní desku, středový panel a přední sedadla." },
  { key: "tachometr", prefix: "10", group: "Interiér", required: true, multi: false, title: "Stav kilometrů", tip: "Zapněte zapalování a vyfoťte přístroje tak, aby byl počet kilometrů ostrý a dobře čitelný." },
  { key: "poskozeni", prefix: "11", group: "Stav vozu", required: false, multi: true, title: "Poškození vozu", tip: "Každé poškození vyfoťte zblízka i s okolím, aby bylo poznat, kde na voze je. Přidejte tolik fotek, kolik je potřeba." },
  { key: "prepravni-list", prefix: "12", group: "Doklady", required: true, multi: true, title: "Přepravní list", tip: "Vyfoťte celý list na rovném podkladu, bez odlesků a s čitelným textem. U více stran přidejte další fotky." },
];

export const INTAKE_GROUPS: IntakeGroup[] = ["Exteriér – celé auto", "Interiér", "Stav vozu", "Doklady"];
export const GENERAL_TIPS = "Foťte na šířku, ostře a ne proti slunci. U všech pohledů exteriéru musí být celé auto v záběru, aby šlo zpětně poznat případné poškození. Před odjezdem přepravce zkontrolujte všechny povinné fotky.";

/** Původní čísla kroků zůstávají čitelná i po doplnění pohledů exteriéru. */
const LEGACY_PREFIXES: Record<string, string> = {
  "predni-tri-ctvrte": "01",
  "zadni-tri-ctvrte": "02",
  "levy-bok": "03",
  "pravy-bok": "04",
  interier: "05",
  tachometr: "06",
  poskozeni: "07",
  "prepravni-list": "08",
};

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
  const key = match[2]?.toLowerCase();
  const step = INTAKE_STEPS.find((item) => item.key === key);
  if (!step) return null;
  return step.prefix === match[1] || LEGACY_PREFIXES[step.key] === match[1] ? step : null;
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
