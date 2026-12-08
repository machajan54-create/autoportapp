import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const emptyEvidenceForm = {
  klient:"", vozidlo:"", vis:"", den:"", termin_text:"", hodina:"", kdo_predava:"", cislo_zakazky:"", poznamka:"", montaze:"", pickup_from:"", complete_by:"",
};
export type EvidenceForm = typeof emptyEvidenceForm;

export function EvidenceOrderForm({form,onChange}:{form:EvidenceForm;onChange:(form:EvidenceForm)=>void}) {
  const fields = [
    ["klient","Klient","text",true], ["vozidlo","Vozidlo","text",true], ["vis","VIS / SPZ","text",false],
    ["cislo_zakazky","Číslo zakázky","text",false], ["den","Den předání","date",false], ["hodina","Hodina předání","time",false],
    ["termin_text","Orientační termín","text",false], ["kdo_predava","Kdo předává","text",false],
    ["pickup_from","Vyzvednutí na mytí od","datetime-local",false], ["complete_by","Dokončit mytí do","datetime-local",false],
  ] as const;
  return <div className="grid gap-3 sm:grid-cols-2">
    {fields.map(([key,label,type,required]) => <div key={key} className="min-w-0 space-y-1">
      <Label htmlFor={`evidence-${key}`}>{label}{required ? " *" : ""}</Label>
      <Input id={`evidence-${key}`} type={type} required={required} value={form[key]} onChange={(event)=>onChange({...form,[key]:event.target.value})} />
    </div>)}
    <div className="space-y-1 sm:col-span-2"><Label htmlFor="evidence-note">Poznámky</Label><Textarea id="evidence-note" value={form.poznamka} onChange={(event)=>onChange({...form,poznamka:event.target.value})} /></div>
    <div className="space-y-1 sm:col-span-2"><Label htmlFor="evidence-montage">Specifikace časově náročnějších montáží</Label><Textarea id="evidence-montage" value={form.montaze} onChange={(event)=>onChange({...form,montaze:event.target.value})} /></div>
  </div>;
}