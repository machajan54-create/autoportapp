import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EVIDENCE_HANDOVER_PEOPLE, EVIDENCE_LOCATIONS } from "@/lib/evidence-options";

export const emptyEvidenceForm = {
  klient:"", vozidlo:"", vis:"", den:"", termin_text:"", hodina:"", kdo_predava:"", lokace:"", cislo_zakazky:"", poznamka:"", montaze:"", pickup_from:"", complete_by:"",
};
export type EvidenceForm = typeof emptyEvidenceForm;

export function EvidenceOrderForm({form,onChange}:{form:EvidenceForm;onChange:(form:EvidenceForm)=>void}) {
  const fields = [
    ["klient","Klient","text",true], ["vozidlo","Vozidlo","text",true], ["vis","VIS / SPZ","text",false],
    ["cislo_zakazky","Číslo zakázky","text",false], ["den","Den předání","date",false], ["hodina","Hodina předání","time",false],
    ["termin_text","Orientační termín","text",false],
    ["pickup_from","Vyzvednutí na mytí od","datetime-local",false], ["complete_by","Dokončit mytí do","datetime-local",false],
  ] as const;
  return <div className="grid gap-3 sm:grid-cols-2">
    {fields.map(([key,label,type,required]) => <div key={key} className="min-w-0 space-y-1">
      <Label htmlFor={`evidence-${key}`}>{label}{required ? " *" : ""}</Label>
      <Input id={`evidence-${key}`} type={type} required={required} value={form[key]} onChange={(event)=>onChange({...form,[key]:event.target.value})} />
    </div>)}
    <div className="min-w-0 space-y-1">
      <Label htmlFor="evidence-person">Kdo</Label>
      <Select value={form.kdo_predava || "__none__"} onValueChange={value=>onChange({...form,kdo_predava:value === "__none__" ? "" : value})}>
        <SelectTrigger id="evidence-person"><SelectValue placeholder="Vyberte uživatele"/></SelectTrigger>
        <SelectContent>
          <SelectItem value="__none__">Nepřiřazeno</SelectItem>
          {form.kdo_predava && !EVIDENCE_HANDOVER_PEOPLE.some(name=>name === form.kdo_predava) && <SelectItem value={form.kdo_predava}>{form.kdo_predava}</SelectItem>}
          {EVIDENCE_HANDOVER_PEOPLE.map(name=><SelectItem key={name} value={name}>{name}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
    <div className="min-w-0 space-y-1">
      <Label htmlFor="evidence-location">Lokace</Label>
      <Select value={form.lokace || "__none__"} onValueChange={value=>onChange({...form,lokace:value === "__none__" ? "" : value})}>
        <SelectTrigger id="evidence-location"><SelectValue placeholder="Vyberte lokaci"/></SelectTrigger>
        <SelectContent><SelectItem value="__none__">Nevybráno</SelectItem>{EVIDENCE_LOCATIONS.map(location=><SelectItem key={location} value={location}>{location}</SelectItem>)}</SelectContent>
      </Select>
    </div>
    <div className="space-y-1 sm:col-span-2"><Label htmlFor="evidence-note">Poznámky</Label><Textarea id="evidence-note" value={form.poznamka} onChange={(event)=>onChange({...form,poznamka:event.target.value})} /></div>
    <div className="space-y-1 sm:col-span-2"><Label htmlFor="evidence-montage">Specifikace časově náročnějších montáží</Label><Textarea id="evidence-montage" value={form.montaze} onChange={(event)=>onChange({...form,montaze:event.target.value})} /></div>
  </div>;
}