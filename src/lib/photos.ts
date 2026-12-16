import { z } from "zod";

export type PhotoGroup = "Exteriér" | "Interiér" | "Doklady a detaily";
export type PhotoStep = {
  key: string;
  prefix: string;
  title: string;
  tip: string;
  group: PhotoGroup;
  required: boolean;
  /** Krok, ke kterému lze přidat libovolný počet fotek. */
  multi: boolean;
  /** Kde stát vůči vozu: 0 = před vozem, po směru hodin při pohledu shora. */
  angle?: number;
};

/** Jediný katalog kroků: používá ho průvodce, třídění i názvy souborů na Disku. */
export const PHOTO_STEPS: PhotoStep[] = [
  { key: "predni-tri-ctvrte-ridic", prefix: "01", group: "Exteriér", required: true, multi: false, angle: 315, title: "Přední tříčtvrteční pohled ze strany řidiče", tip: "Hlavní fotka inzerátu. Postavte se šikmo před levý přední roh, celé auto v záběru, přední kola mírně natočená k vám." },
  { key: "predek", prefix: "02", group: "Exteriér", required: true, multi: false, angle: 0, title: "Předek zpříma", tip: "Postavte se přesně před střed vozu, foťák ve výšce světel." },
  { key: "levy-bok", prefix: "03", group: "Exteriér", required: true, multi: false, angle: 270, title: "Levý bok", tip: "Kolmo na vůz, celé auto od nárazníku po nárazník, foťák ve výšce pasu." },
  { key: "zadni-tri-ctvrte-leva", prefix: "04", group: "Exteriér", required: true, multi: false, angle: 225, title: "Zadní tříčtvrteční pohled zleva", tip: "Šikmo za levý zadní roh, aby byla vidět záď i celý bok." },
  { key: "zad", prefix: "05", group: "Exteriér", required: true, multi: false, angle: 180, title: "Záď zpříma", tip: "Přesně za střed vozu, čitelné označení modelu." },
  { key: "pravy-bok", prefix: "06", group: "Exteriér", required: true, multi: false, angle: 90, title: "Pravý bok", tip: "Kolmo na vůz ze strany spolujezdce, stejná vzdálenost jako u levého boku." },
  { key: "predni-tri-ctvrte-spolujezdec", prefix: "07", group: "Exteriér", required: true, multi: false, angle: 45, title: "Přední tříčtvrteční pohled zprava", tip: "Šikmo před pravý přední roh, celé auto v záběru." },
  { key: "kolo", prefix: "08", group: "Exteriér", required: false, multi: false, title: "Detail kola a disku", tip: "Čisté kolo zblízka, vidět disk i vzorek pneumatiky." },
  { key: "svetlomet", prefix: "09", group: "Exteriér", required: false, multi: false, title: "Detail předního světlometu", tip: "Zapnutá světla, foťte mírně ze strany, ať se neodrážíte." },
  { key: "palubni-deska", prefix: "10", group: "Interiér", required: true, multi: false, title: "Palubní deska od dveří řidiče", tip: "Otevřené dveře řidiče, v záběru volant, deska i středový panel." },
  { key: "pristroje", prefix: "11", group: "Interiér", required: true, multi: false, title: "Volant a přístroje se stavem km", tip: "Zapněte zapalování, stav kilometrů musí být čitelný." },
  { key: "displej", prefix: "12", group: "Interiér", required: false, multi: false, title: "Středový displej a konzole", tip: "Zapnutý displej s hlavní nabídkou, bez odlesků." },
  { key: "predni-sedadla", prefix: "13", group: "Interiér", required: true, multi: false, title: "Přední sedadla", tip: "Od otevřených dveří spolujezdce, obě sedadla v záběru." },
  { key: "zadni-sedadla", prefix: "14", group: "Interiér", required: true, multi: false, title: "Zadní sedadla", tip: "Od otevřených zadních dveří, vidět místo na nohy." },
  { key: "kufr", prefix: "15", group: "Interiér", required: true, multi: false, title: "Zavazadlový prostor", tip: "Otevřený a prázdný kufr, foťte zpříma od zádi." },
  { key: "motor", prefix: "16", group: "Interiér", required: false, multi: false, title: "Motorový prostor", tip: "Otevřená kapota, celý motorový prostor shora." },
  { key: "vin-stitek", prefix: "17", group: "Doklady a detaily", required: false, multi: false, title: "VIN štítek", tip: "Štítek ve dveřích nebo VIN za čelním sklem, ostře a čitelně." },
  { key: "klice", prefix: "18", group: "Doklady a detaily", required: false, multi: false, title: "Klíče", tip: "Všechny klíče od vozu na čistém podkladu." },
  { key: "servisni-knizka", prefix: "19", group: "Doklady a detaily", required: false, multi: false, title: "Servisní knížka", tip: "Stránka s posledními záznamy." },
  { key: "vada", prefix: "20", group: "Doklady a detaily", required: false, multi: true, title: "Vady a poškození", tip: "Každou vadu vyfoťte zblízka i s okolím, aby bylo poznat, kde na voze je." },
  { key: "dalsi", prefix: "21", group: "Doklady a detaily", required: false, multi: true, title: "Další fotky", tip: "Výbava navíc, příslušenství a cokoli, co prodává." },
];

export const PHOTO_GROUPS: PhotoGroup[] = ["Exteriér", "Interiér", "Doklady a detaily"];
export const EXTRA_STEP_KEY = "dalsi";
export const GENERAL_TIPS = "Foťte na šířku, z výšky pasu a ne proti slunci. Auto má být čisté a kolem něj kousek místa.";

export type DrivePhoto = { id: string; name: string; createdTime: string };
export type PhotoSetStatus = "rozfoceno" | "hotovo";

export function stepByKey(key: string): PhotoStep | undefined {
  return PHOTO_STEPS.find((step) => step.key === key);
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

/**
 * Najde VIN v textu přečteném z fotky. Písmena I, O a Q ve VIN neexistují,
 * takže je bere jako špatně přečtené číslice 1 a 0.
 */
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
export function photoFileName(step: PhotoStep, at: Date = new Date()): string {
  return step.multi ? `${step.prefix}_${step.key}_${stamp(at)}.jpg` : `${step.prefix}_${step.key}.jpg`;
}

/** Podle názvu souboru pozná krok; null znamená nezařazenou fotku. */
export function stepOfFile(name: string): PhotoStep | null {
  const match = /^(\d{2})_([a-z0-9-]+?)(?:_[0-9-]+)?\.jpe?g$/i.exec(name);
  if (!match) return null;
  const step = PHOTO_STEPS.find((item) => item.prefix === match[1] && item.key === match[2]?.toLowerCase());
  return step ?? null;
}

export function groupPhotos(files: DrivePhoto[]): { byStep: Record<string, DrivePhoto[]>; unsorted: DrivePhoto[] } {
  const byStep: Record<string, DrivePhoto[]> = {};
  const unsorted: DrivePhoto[] = [];
  for (const file of files) {
    const step = stepOfFile(file.name);
    if (step) (byStep[step.key] ??= []).push(file);
    else unsorted.push(file);
  }
  return { byStep, unsorted };
}

/** Focení je hotové, když má každý povinný krok aspoň jednu fotku. */
export function photoSetProgress(fileNames: string[]): { status: PhotoSetStatus; requiredDone: number; requiredTotal: number; missing: PhotoStep[]; count: number } {
  const present = new Set(fileNames.map((name) => stepOfFile(name)?.key));
  const required = PHOTO_STEPS.filter((step) => step.required);
  const missing = required.filter((step) => !present.has(step.key));
  return { status: missing.length ? "rozfoceno" : "hotovo", requiredDone: required.length - missing.length, requiredTotal: required.length, missing, count: fileNames.length };
}
