export type EvidenceImportRow = {
  klient: string;
  vozidlo: string;
  vis: string;
  den: string | null;
  termin_text: string;
  hodina: string;
  kdo_predava: string;
  cislo_zakazky: string;
  poznamka: string;
  montaze: string;
};

export function evidenceIdentity(row: { vis?: string | null; cislo_zakazky?: string | null; klient: string; vozidlo: string }): string {
  const normalized = (value: string) => value.trim().toLocaleUpperCase("cs-CZ").replace(/\s+/g, " ");
  if (row.vis?.trim()) return `vis:${normalized(row.vis)}`;
  if (row.cislo_zakazky?.trim()) return `order:${normalized(row.cislo_zakazky)}`;
  return `client:${normalized(row.klient)}:${normalized(row.vozidlo)}`;
}

export function parseEvidenceDate(value: string, year: number): string | null {
  const match = /^(\d{1,2})\s*\.\s*(\d{1,2})\s*\.(?:\s*(\d{4}))?$/.exec(value.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const actualYear = match[3] ? Number(match[3]) : year;
  const date = new Date(Date.UTC(actualYear, month - 1, day));
  if (date.getUTCFullYear() !== actualYear || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${actualYear}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseEvidencePaste(text: string, year: number) {
  const rows: EvidenceImportRow[] = [];
  const warnings: string[] = [];
  const keys = new Set<string>();
  let duplicates = 0;
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    const cells = line.split("\t").map((cell) => cell.trim());
    const klient = cells[0] || "";
    const vozidlo = cells[1] || "";
    if (!klient || /^KLIENT$/i.test(klient) || line.includes("PLÁN") || !line.trim()) continue;
    if (!vozidlo || cells.length < 3) {
      warnings.push(`Řádek ${index + 1}: chybí klient, vozidlo nebo oddělení sloupců.`);
      continue;
    }
    const rawDate = cells[3] || "";
    const rawTime = cells[4] || "";
    const timeMatch = /^(\d{1,2})[.:](\d{2})$/.exec(rawTime);
    const time = timeMatch && Number(timeMatch[1]) < 24 && Number(timeMatch[2]) < 60
      ? `${String(timeMatch[1]).padStart(2, "0")}:${timeMatch[2]}` : rawTime;
    const row: EvidenceImportRow = {
      klient, vozidlo, vis: cells[2] || "", den: parseEvidenceDate(rawDate, year), termin_text: rawDate,
      hodina: time, kdo_predava: cells[5] || "", cislo_zakazky: cells[6] || "", poznamka: cells[7] || "", montaze: cells[8] || "",
    };
    const key = evidenceIdentity(row);
    if (keys.has(key)) { duplicates++; continue; }
    keys.add(key);
    rows.push(row);
  }
  return { rows, warnings, duplicates };
}