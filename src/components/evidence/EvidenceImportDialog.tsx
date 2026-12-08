import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { parseEvidencePaste } from "@/lib/evidence-import";
import { importEvidenceOrders } from "@/lib/evidence.functions";

export function EvidenceImportDialog({onImported}:{onImported:()=>void}) {
  const [open,setOpen]=useState(false);
  const [text,setText]=useState("");
  const [year,setYear]=useState(2026);
  const [busy,setBusy]=useState(false);
  const parsed=useMemo(()=>parseEvidencePaste(text,year),[text,year]);
  const runImport=useServerFn(importEvidenceOrders);
  async function submit() {
    setBusy(true);
    try {
      const result=await runImport({data:{rows:parsed.rows}});
      toast.success(`Přidáno ${result.imported} zakázek; vynecháno ${result.skipped+parsed.duplicates} duplicit.`);
      setOpen(false); setText(""); onImported();
    } catch(error) {toast.error(error instanceof Error ? error.message : "Import selhal.");}
    finally {setBusy(false);}
  }
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button variant="outline" size="sm"><Upload className="mr-1 h-4 w-4"/>Import z tabulky</Button></DialogTrigger>
    <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl">
      <DialogHeader><DialogTitle>Import zakázek</DialogTitle></DialogHeader>
      <div className="space-y-2"><Label htmlFor="import-year">Rok termínů</Label><Input id="import-year" type="number" min={2000} max={2100} value={year} onChange={e=>setYear(Number(e.target.value))}/></div>
      <div className="space-y-2"><Label htmlFor="import-paste">Řádky z Excelu: klient, vozidlo, VIS, den, hodina, kdo, číslo zakázky, poznámky, montáže</Label><Textarea id="import-paste" rows={7} value={text} onChange={e=>setText(e.target.value)}/></div>
      <div className="text-sm">{parsed.rows.length} zakázek · {parsed.duplicates} duplicit</div>
      {parsed.warnings.map(w=><p key={w} className="text-sm text-destructive">{w}</p>)}
      {parsed.rows.length>0 && <div className="max-h-56 overflow-auto border"><table className="w-full text-sm"><thead><tr>{["Klient","Vozidlo","VIS","Termín","Montáže"].map(h=><th key={h} className="p-2 text-left">{h}</th>)}</tr></thead><tbody>{parsed.rows.map((r,i)=><tr key={i} className="border-t"><td className="p-2">{r.klient}</td><td className="p-2">{r.vozidlo}</td><td className="p-2">{r.vis}</td><td className="p-2">{r.termin_text || "—"}</td><td className="p-2">{r.montaze || "—"}</td></tr>)}</tbody></table></div>}
      <DialogFooter><Button variant="ghost" onClick={()=>setOpen(false)}>Zrušit</Button><Button disabled={busy || !parsed.rows.length || parsed.warnings.length>0 || year<2000 || year>2100} onClick={submit}>{busy ? "Importuji…" : "Importovat zakázky"}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}