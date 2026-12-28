import { createFileRoute, useNavigate, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import { RequestDeleteButton } from "@/components/RequestDeleteButton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowLeft, FileText, Loader2, Upload, AlertTriangle, Trash2, Eye, Search } from "lucide-react";
import { lookupVin } from "@/lib/vin-lookup.functions";

import { supabase } from "@/integrations/supabase/client";
import {
  getVykup,
  upsertVykup,
  formatKc,
  marze,
  provize,
  ZNACKY,
  ZDROJE,
  STAVY,
  type Vykup,
} from "@/lib/vykupy";
import { listEmployees, getMyAccess } from "@/lib/claims.functions";
import { listClients } from "@/lib/clients.functions";
import {
  listVykupPhotos,
  recordVykupPhoto,
  updateVykupPhotoDefect,
  deleteVykupPhoto,
  getVykupPhotoUrl,
} from "@/lib/vykup-photos.functions";
import { generateVykupContract } from "@/lib/vykup-contract.functions";
import { resizeImage } from "@/lib/resize-image";
import { korunySlovy } from "@/lib/cislo-slovy";
import { cn } from "@/lib/utils";

function parsePrice(raw: string): number {
  const cleaned = String(raw).replace(/\s|\u00a0/g, "").replace(/[^\d.,-]/g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}


export const Route = createFileRoute("/_authenticated/vykupy/$id")({
  component: VykupForm,
});

type FormState = {
  znacka: string;
  model: string;
  rok_vyroby: string;
  pocet_km: string;
  barva: string;
  new_in_cz: "" | "yes" | "no";
  service_history: "" | "yes" | "no";
  klient: string;
  telefon: string;
  zdroj: string;
  zpracoval: string;
  naceneno_od: string;
  owner_expectation_czk: string;
  vykoupeno_za: string;
  prodano_za: string;
  naklady: string;
  naklady_popis: string;
  provize_vyplacena: boolean;
  datum_vykupu: string;
  stav: string;
  poznamka: string;
  follow_up_at: string;
  internal_priced_by_user_id: string;
  internal_priced_amount: string;
  internal_priced_at: string;
  internal_priced_by_name: string;
  external_priced_by: string;
  external_priced_amount: string;
  external_priced_at: string;
};

const empty: FormState = {
  znacka: "Citroën",
  model: "",
  rok_vyroby: "",
  pocet_km: "",
  barva: "",
  new_in_cz: "",
  service_history: "",
  klient: "",
  telefon: "",
  zdroj: "",
  zpracoval: "",
  naceneno_od: "",
  owner_expectation_czk: "",
  vykoupeno_za: "",
  prodano_za: "",
  naklady: "0",
  naklady_popis: "",
  provize_vyplacena: false,
  datum_vykupu: "",
  stav: "Nacenění",
  poznamka: "",
  follow_up_at: "",
  internal_priced_by_user_id: "",
  internal_priced_amount: "",
  internal_priced_at: "",
  internal_priced_by_name: "",
  external_priced_by: "",
  external_priced_amount: "",
  external_priced_at: "",
};

function toNum(s: string): number | null {
  if (s.trim() === "") return null;
  const n = Number(s.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function fromVykup(v: Vykup): FormState {
  return {
    znacka: v.znacka,
    model: v.model,
    rok_vyroby: v.rok_vyroby?.toString() ?? "",
    pocet_km: v.pocet_km?.toString() ?? "",
    barva: v.barva ?? "",
    new_in_cz: v.new_in_cz === true ? "yes" : v.new_in_cz === false ? "no" : "",
    service_history: v.service_history === true ? "yes" : v.service_history === false ? "no" : "",
    klient: v.klient,
    telefon: v.telefon ?? "",
    zdroj: v.zdroj ?? "Jiné",
    zpracoval: v.zpracoval ?? "",
    naceneno_od: v.naceneno_od?.toString() ?? "",
    owner_expectation_czk: v.owner_expectation_czk?.toString() ?? "",
    vykoupeno_za: v.vykoupeno_za?.toString() ?? "",
    prodano_za: v.prodano_za?.toString() ?? "",
    naklady: (v.naklady ?? 0).toString(),
    naklady_popis: v.naklady_popis ?? "",
    provize_vyplacena: v.provize_vyplacena === true,
    datum_vykupu: v.datum_vykupu ?? "",
    stav: v.stav,
    poznamka: v.poznamka ?? "",
    follow_up_at: v.follow_up_at ? v.follow_up_at.slice(0, 16) : "",
    internal_priced_by_user_id:
      v.internal_priced_by_user_id ?? (v.internal_priced_by_name ? "__other__" : ""),
    internal_priced_amount: v.internal_priced_amount?.toString() ?? "",
    internal_priced_at: v.internal_priced_at ? v.internal_priced_at.slice(0, 10) : "",
    internal_priced_by_name: v.internal_priced_by_name ?? "",
    external_priced_by: v.external_priced_by ?? "",
    external_priced_amount: v.external_priced_amount?.toString() ?? "",
    external_priced_at: v.external_priced_at ? v.external_priced_at.slice(0, 10) : "",
  };
}

function VykupForm() {
  const { id } = useParams({ from: "/_authenticated/vykupy/$id" });
  const isNew = id === "novy";
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>(empty);
  const [saving, setSaving] = useState(false);
  const [autoSaving, setAutoSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const skipAutoSaveRef = useRef(true);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const followUpBaselineRef = useRef<string>("");
  const creatingRef = useRef(false);
  const fetchEmployees = useServerFn(listEmployees);
  const { data: employees } = useQuery({
    queryKey: ["employees"],
    queryFn: () => fetchEmployees({}),
  });
  const fetchClients = useServerFn(listClients);
  const { data: clientsData } = useQuery({
    queryKey: ["clients"],
    queryFn: () => fetchClients({}),
  });
  const clientList = (clientsData?.rows ?? []) as Array<{
    id: string;
    full_name: string;
    phone: string | null;
  }>;
  const fetchAccess = useServerFn(getMyAccess);
  const { data: access } = useQuery({
    queryKey: ["my-access"],
    queryFn: () => fetchAccess({}),
  });
  const modules = (access?.modules ?? []) as string[];
  const isAdmin = !!access?.isAdmin;
  const canFull = isAdmin || modules.includes("vykupy");
  const canExternalOnly = !canFull && modules.includes("vykupy_external");
  const ro = canExternalOnly; // read-only mode for everything except externí nacenění
  const currentUserId = (access as any)?.userId as string | undefined;
  const currentUserName = ((access as any)?.userName as string | undefined) ?? "";

  // Externí přístup nesmí zakládat nový výkup – rovnou pryč.
  useEffect(() => {
    if (isNew && access && canExternalOnly) {
      toast.error("Nemáte oprávnění zakládat nový výkup.");
      navigate({ to: "/vykupy" });
    }
  }, [isNew, access, canExternalOnly, navigate]);

  // Předvyplnění „Zpracoval" jménem přihlášeného uživatele u nového výkupu.
  useEffect(() => {
    if (isNew && currentUserName && !form.zpracoval) {
      skipAutoSaveRef.current = true;
      setForm((f) => (f.zpracoval ? f : { ...f, zpracoval: currentUserName }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, currentUserName]);

  const { data: existing } = useQuery({
    queryKey: ["vykup", id],
    queryFn: () => getVykup(id),
    enabled: !isNew,
  });

  useEffect(() => {
    if (existing) {
      skipAutoSaveRef.current = true;
      const next = fromVykup(existing);
      followUpBaselineRef.current = next.follow_up_at;
      setForm(next);
    }
  }, [existing]);

  const liveMarze = marze({
    prodano_za: toNum(form.prodano_za),
    vykoupeno_za: toNum(form.vykoupeno_za),
    naklady: toNum(form.naklady) ?? 0,
  });

  const liveProvize = provize({
    prodano_za: toNum(form.prodano_za),
    vykoupeno_za: toNum(form.vykoupeno_za),
    naklady: toNum(form.naklady) ?? 0,
  });

  function set<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function buildPayload(): Partial<Vykup> {
    // Auto-doplnění: datum výkupu při přechodu do stavu „Vykoupeno".
    const autoDatumVykupu =
      form.datum_vykupu ||
      (form.stav === "Vykoupeno" ? new Date().toISOString().slice(0, 10) : null);
    const fullPayload: Partial<Vykup> = {
      znacka: form.znacka,
      model: form.model.trim(),
      rok_vyroby: toNum(form.rok_vyroby) ?? null,
      pocet_km: toNum(form.pocet_km) ?? null,
      barva: form.barva.trim() || null,
      new_in_cz: form.new_in_cz === "" ? null : form.new_in_cz === "yes",
      service_history: form.service_history === "" ? null : form.service_history === "yes",
      klient: form.klient.trim(),
      telefon: form.telefon.trim() || null,
      zdroj: form.zdroj || null,
      zpracoval: form.zpracoval.trim() || null,
      naceneno_od: toNum(form.naceneno_od) ?? null,
      owner_expectation_czk: toNum(form.owner_expectation_czk) ?? null,
      vykoupeno_za: toNum(form.vykoupeno_za) ?? null,
      prodano_za: toNum(form.prodano_za) ?? null,
      naklady: toNum(form.naklady) ?? 0,
      naklady_popis: form.naklady_popis.trim() || null,
      provize_vyplacena: form.provize_vyplacena,
      provize_vyplacena_at: form.provize_vyplacena
        ? (existing?.provize_vyplacena_at ?? new Date().toISOString())
        : null,
      datum_vykupu: autoDatumVykupu,
      stav: form.stav,
      poznamka: form.poznamka.trim() || null,
      follow_up_at: form.follow_up_at ? new Date(form.follow_up_at).toISOString() : null,
      internal_priced_by_user_id:
        form.internal_priced_by_user_id && form.internal_priced_by_user_id !== "__other__"
          ? form.internal_priced_by_user_id
          : null,
      internal_priced_amount: toNum(form.internal_priced_amount) ?? null,
      internal_priced_at: form.internal_priced_at || null,
      internal_priced_by_name:
        form.internal_priced_by_user_id === "__other__"
          ? form.internal_priced_by_name.trim() || null
          : null,
      external_priced_by: form.external_priced_by.trim() || null,
      external_priced_amount: toNum(form.external_priced_amount) ?? null,
      external_priced_at: form.external_priced_at || null,
    };
    // Reset notifikace pouze pokud se follow_up_at reálně změnilo.
    if (form.follow_up_at !== followUpBaselineRef.current) {
      (fullPayload as any).follow_up_notified_at = null;
    }
    const extOnlyPayload: Partial<Vykup> = {
      external_priced_by: form.external_priced_by.trim() || null,
      external_priced_amount: toNum(form.external_priced_amount) ?? null,
      external_priced_at: form.external_priced_at || null,
    };
    return canFull ? fullPayload : extOnlyPayload;
  }

  // Validace stavových přechodů.
  function validateStav(): string | null {
    if (form.stav === "Vykoupeno" && toNum(form.vykoupeno_za) == null) {
      return 'Pro stav „Vykoupeno" vyplňte cenu Vykoupeno za.';
    }
    if (form.stav === "Prodáno") {
      if (toNum(form.vykoupeno_za) == null)
        return 'Pro stav „Prodáno" vyplňte i cenu Vykoupeno za.';
      if (toNum(form.prodano_za) == null) return 'Pro stav „Prodáno" vyplňte cenu Prodáno za.';
    }
    return null;
  }

  // Automatické doplnění dat u nacenění při vyplnění částky.
  useEffect(() => {
    if (!canFull) return;
    setForm((f) => {
      const patch: Partial<FormState> = {};
      if (toNum(f.internal_priced_amount) != null && !f.internal_priced_at) {
        patch.internal_priced_at = new Date().toISOString().slice(0, 10);
      }
      if (
        toNum(f.internal_priced_amount) != null &&
        !f.internal_priced_by_user_id &&
        currentUserId
      ) {
        patch.internal_priced_by_user_id = currentUserId;
      }
      if (toNum(f.external_priced_amount) != null && !f.external_priced_at) {
        patch.external_priced_at = new Date().toISOString().slice(0, 10);
      }
      return Object.keys(patch).length ? { ...f, ...patch } : f;
    });
  }, [form.internal_priced_amount, form.external_priced_amount, canFull, currentUserId]);

  // Automatické ukládání (debounce 1,5 s) – pro existující i nové (koncept).
  useEffect(() => {
    if (skipAutoSaveRef.current) {
      skipAutoSaveRef.current = false;
      return;
    }
    if (saving || creatingRef.current) return;
    if (canFull && (!form.klient.trim() || !form.model.trim())) return;
    if (!canFull && !canExternalOnly) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(async () => {
      setAutoSaving(true);
      try {
        const payload = buildPayload();
        if (isNew) {
          if (!canFull) return;
          creatingRef.current = true;
          const newId = await upsertVykup(payload);
          setLastSavedAt(new Date());
          qc.invalidateQueries({ queryKey: ["vykupy"] });
          // Přesměrujeme na ostrou URL – zpřístupní fotky a PDF smlouvu.
          navigate({ to: "/vykupy/$id", params: { id: newId }, replace: true });
        } else {
          payload.id = id;
          await upsertVykup(payload);
          setLastSavedAt(new Date());
          followUpBaselineRef.current = form.follow_up_at;
          qc.invalidateQueries({ queryKey: ["vykupy"] });
        }
      } catch {
        toast.error("Automatické uložení selhalo");
      } finally {
        setAutoSaving(false);
      }
    }, 1500);
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, isNew, canFull, canExternalOnly, id]);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (canFull && (!form.klient.trim() || !form.model.trim())) {
      toast.error("Vyplňte alespoň klienta a model.");
      return;
    }
    if (canFull) {
      const stavErr = validateStav();
      if (stavErr) {
        toast.error(stavErr);
        return;
      }
    }
    setSaving(true);
    try {
      const payload = buildPayload();
      if (!isNew) payload.id = id;
      if (isNew && !canFull) {
        toast.error("Nemáte oprávnění vytvořit nový výkup.");
        setSaving(false);
        return;
      }
      const savedId = await upsertVykup(payload);
      toast.success(isNew ? "Výkup vytvořen" : "Uloženo");
      setLastSavedAt(new Date());
      followUpBaselineRef.current = form.follow_up_at;
      qc.invalidateQueries({ queryKey: ["vykupy"] });
      qc.invalidateQueries({ queryKey: ["vykup", id] });
      if (isNew) {
        navigate({ to: "/vykupy/$id", params: { id: savedId }, replace: true });
      }
    } catch (err) {
      toast.error("Chyba při ukládání");
    } finally {
      setSaving(false);
    }
  }

  if (!isNew && existing === null) {
    return (
      <AdminShell requireModule={["vykupy", "vykupy_external"]}>
        <div className="mx-auto max-w-3xl px-4 py-8 md:py-10">
          <h1 className="text-2xl font-bold">Výkup nebyl nalezen</h1>
          <p className="mt-2 text-sm text-muted-foreground">Záznam neexistuje, nebo k němu nemáte přístup.</p>
          <Button className="mt-4" onClick={() => navigate({ to: "/vykupy" })}>
            <ArrowLeft className="mr-1 h-4 w-4" /> Zpět na výkupy
          </Button>
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell requireModule={["vykupy", "vykupy_external"]}>
      <div className="mx-auto max-w-3xl px-4 py-8 md:py-10">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate({ to: "/vykupy" })}
          className="mb-3 -ml-2"
        >
          <ArrowLeft className="mr-1 h-4 w-4" /> Zpět
        </Button>
        <h1 className="text-2xl font-bold md:text-3xl">
          {isNew ? "Nový výkup" : canExternalOnly ? "Externí nacenění" : "Upravit výkup"}
        </h1>
        {canExternalOnly && (
          <p className="mt-2 text-sm text-muted-foreground">
            Máte přístup pouze k vyplnění externího nacenění. Ostatní pole jsou pouze pro čtení.
          </p>
        )}

        <form onSubmit={onSave} className="mt-6 space-y-6 rounded-xl border bg-card p-5">
          <Section title="Vozidlo">
            <Field label="Značka">
              <Select value={form.znacka} onValueChange={(v) => set("znacka", v)} disabled={ro}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ZNACKY.map((z) => (
                    <SelectItem key={z} value={z}>
                      {z}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Model">
              <Input
                value={form.model}
                onChange={(e) => set("model", e.target.value)}
                required={!ro}
                readOnly={ro}
              />
            </Field>
            <Field label="Rok výroby">
              <Input
                type="number"
                value={form.rok_vyroby}
                onChange={(e) => set("rok_vyroby", e.target.value)}
                readOnly={ro}
              />
            </Field>
            <Field label="Počet km">
              <Input
                type="number"
                value={form.pocet_km}
                onChange={(e) => set("pocet_km", e.target.value)}
                readOnly={ro}
              />
            </Field>
            <Field label="Barva">
              <Input
                value={form.barva}
                onChange={(e) => set("barva", e.target.value)}
                readOnly={ro}
                placeholder="např. černá metalíza"
              />
            </Field>
            <Field label="Nové v ČR">
              <Select
                value={form.new_in_cz || "unknown"}
                onValueChange={(v) => set("new_in_cz", v === "unknown" ? "" : (v as "yes" | "no"))}
                disabled={ro}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unknown">— neuvedeno —</SelectItem>
                  <SelectItem value="yes">Ano</SelectItem>
                  <SelectItem value="no">Ne</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Servisní historie">
              <Select
                value={form.service_history || "unknown"}
                onValueChange={(v) =>
                  set("service_history", v === "unknown" ? "" : (v as "yes" | "no"))
                }
                disabled={ro}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unknown">— neuvedeno —</SelectItem>
                  <SelectItem value="yes">Ano</SelectItem>
                  <SelectItem value="no">Ne</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </Section>

          <Section title="Klient">
            <Field label="Klient">
              <>
                <Input
                  value={form.klient}
                  onChange={(e) => {
                    const v = e.target.value;
                    set("klient", v);
                    const match = clientList.find((c) => c.full_name === v);
                    if (match && match.phone && !form.telefon) set("telefon", match.phone);
                  }}
                  required={!ro}
                  readOnly={ro}
                  list="vykup-clients"
                  placeholder="Začněte psát – najde v evidenci klientů"
                />
                <datalist id="vykup-clients">
                  {clientList.map((c) => (
                    <option key={c.id} value={c.full_name} />
                  ))}
                </datalist>
              </>
            </Field>
            <Field label="Telefon">
              <Input
                value={form.telefon}
                onChange={(e) => set("telefon", e.target.value)}
                readOnly={ro}
              />
            </Field>
            <Field label="Zdroj">
              <Select
                value={form.zdroj || "none"}
                onValueChange={(v) => set("zdroj", v === "none" ? "" : v)}
                disabled={ro}
              >
                <SelectTrigger>
                  <SelectValue placeholder="— vyberte —" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— vyberte —</SelectItem>
                  {ZDROJE.map((z) => (
                    <SelectItem key={z} value={z}>
                      {z}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Zpracoval">
              <Select
                value={form.zpracoval || "none"}
                onValueChange={(v) => set("zpracoval", v === "none" ? "" : v)}
                disabled={ro}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Vyberte…" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— nezadáno —</SelectItem>
                  {(employees ?? []).map((u) => (
                    <SelectItem key={u.id} value={u.name}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </Section>

          {canFull && (
            <Section title="Cenová kalkulace">
              <Field label="Představa majitele (Kč)">
                <Input
                  type="number"
                  value={form.owner_expectation_czk}
                  onChange={(e) => set("owner_expectation_czk", e.target.value)}
                />
              </Field>
              <Field label="Naceněno od (Kč)">
                <Input
                  type="number"
                  value={form.naceneno_od}
                  onChange={(e) => set("naceneno_od", e.target.value)}
                />
              </Field>
              <Field label="Vykoupeno za (Kč)">
                <Input
                  type="number"
                  value={form.vykoupeno_za}
                  onChange={(e) => set("vykoupeno_za", e.target.value)}
                />
              </Field>
              <Field label="Prodáno za (Kč)">
                <Input
                  type="number"
                  value={form.prodano_za}
                  onChange={(e) => set("prodano_za", e.target.value)}
                />
              </Field>
              <Field label="Náklady (Kč)">
                <Input
                  type="number"
                  value={form.naklady}
                  onChange={(e) => set("naklady", e.target.value)}
                />
              </Field>
              <div className="sm:col-span-2">
                <Label className="mb-1.5 block text-sm">
                  Náklady – popis (myčka, oprava, příprava…)
                </Label>
                <Textarea
                  rows={2}
                  value={form.naklady_popis}
                  onChange={(e) => set("naklady_popis", e.target.value)}
                  placeholder="např. Myčka 500, oprava nárazníku 3 200, příprava 1 000"
                />
              </div>
              <div className="sm:col-span-2">
                <div
                  className={cn(
                    "rounded-lg border p-3 text-sm",
                    liveMarze == null && "bg-muted text-muted-foreground",
                    liveMarze != null &&
                      liveMarze >= 0 &&
                      "border-success/30 bg-success/10 text-success",
                    liveMarze != null &&
                      liveMarze < 0 &&
                      "border-destructive/30 bg-destructive/10 text-destructive",
                  )}
                >
                  <span className="font-medium">Marže: </span>
                  <span className="tabular-nums font-bold">
                    {liveMarze == null
                      ? "vyplňte prodáno, vykoupeno; náklady se odečtou"
                      : formatKc(liveMarze)}
                  </span>
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-violet-200 bg-violet-50 p-3 text-sm text-violet-900">
                  <div>
                    <span className="font-medium">Provize (10 % ze zisku bez DPH): </span>
                    <span className="tabular-nums font-bold">
                      {liveProvize == null ? "—" : formatKc(liveProvize)}
                    </span>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-violet-600"
                      checked={form.provize_vyplacena}
                      onChange={(e) => set("provize_vyplacena", e.target.checked)}
                    />
                    Vyrovnáno / vyplaceno
                  </label>
                </div>
              </div>
            </Section>
          )}

          {canFull && (
            <Section title="Nacenění – interní">
              <Field label="Kdo nacenil (zaměstnanec)">
                <Select
                  value={form.internal_priced_by_user_id || "none"}
                  onValueChange={(v) => set("internal_priced_by_user_id", v === "none" ? "" : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Vyberte…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— nezadáno —</SelectItem>
                    {(employees ?? []).map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name}
                      </SelectItem>
                    ))}
                    <SelectItem value="__other__">Jiný…</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              {form.internal_priced_by_user_id === "__other__" && (
                <Field label="Jméno (jiný)">
                  <Input
                    value={form.internal_priced_by_name}
                    onChange={(e) => set("internal_priced_by_name", e.target.value)}
                    placeholder="Jméno osoby, která nacenila"
                  />
                </Field>
              )}
              <Field label="Interní nacenění (Kč)">
                <Input
                  type="number"
                  value={form.internal_priced_amount}
                  onChange={(e) => set("internal_priced_amount", e.target.value)}
                />
              </Field>
              <Field label="Datum interního nacenění">
                <Input
                  type="date"
                  value={form.internal_priced_at}
                  onChange={(e) => set("internal_priced_at", e.target.value)}
                />
              </Field>
            </Section>
          )}

          <Section title="Nacenění – externí">
            <Field label="Kdo nacenil (firma / jméno)">
              <Input
                value={form.external_priced_by}
                onChange={(e) => set("external_priced_by", e.target.value)}
                placeholder="např. AAA Auto"
              />
            </Field>
            <Field label="Externí nacenění (Kč)">
              <Input
                type="number"
                value={form.external_priced_amount}
                onChange={(e) => set("external_priced_amount", e.target.value)}
              />
            </Field>
            <Field label="Datum externího nacenění">
              <Input
                type="date"
                value={form.external_priced_at}
                onChange={(e) => set("external_priced_at", e.target.value)}
              />
            </Field>
          </Section>

          {canFull && (
            <Section title="Stav">
              <Field label="Datum výkupu">
                <Input
                  type="date"
                  value={form.datum_vykupu}
                  onChange={(e) => set("datum_vykupu", e.target.value)}
                />
              </Field>
              <Field label="Stav">
                <Select value={form.stav} onValueChange={(v) => set("stav", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STAVY.map((z) => (
                      <SelectItem key={z} value={z}>
                        {z}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Follow-up (připomínka e-mailem)">
                <>
                  <Input
                    type="datetime-local"
                    value={form.follow_up_at}
                    min={new Date(Date.now() - new Date().getTimezoneOffset() * 60_000)
                      .toISOString()
                      .slice(0, 16)}
                    onChange={(e) => set("follow_up_at", e.target.value)}
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Připomínku pošleme e-mailem přihlášenému uživateli v tento čas.
                  </p>
                </>
              </Field>
              {existing?.stav_changed_at && (
                <Field label="Ve stavu od">
                  <Input
                    readOnly
                    value={`${new Date(existing.stav_changed_at).toLocaleDateString("cs-CZ")} (${daysSince(existing.stav_changed_at)} dní)`}
                  />
                </Field>
              )}
              <div className="sm:col-span-2">
                <Label className="mb-1.5 block text-sm">Poznámka</Label>
                <Textarea
                  rows={3}
                  value={form.poznamka}
                  onChange={(e) => set("poznamka", e.target.value)}
                />
              </div>
            </Section>
          )}

          <div className="flex justify-end gap-2">
            {!isNew && (
              <div className="mr-auto flex items-center text-xs text-muted-foreground">
                {autoSaving
                  ? "Automaticky ukládám…"
                  : lastSavedAt
                    ? `Automaticky uloženo v ${lastSavedAt.toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit" })}`
                    : "Změny se ukládají automaticky"}
              </div>
            )}
            {isNew && canFull && (
              <div className="mr-auto flex items-center text-xs text-muted-foreground">
                {autoSaving
                  ? "Zakládám koncept…"
                  : "Koncept se uloží automaticky po vyplnění klienta a modelu"}
              </div>
            )}
            <Button type="button" variant="ghost" onClick={() => navigate({ to: "/vykupy" })}>
              Zrušit
            </Button>
            {!isNew && canFull && <ContractPdfButton vykupId={id} />}
            {(canFull || (!isNew && canExternalOnly)) && (
              <Button
                type="submit"
                disabled={saving}
                className="bg-primary text-white hover:bg-primary"
              >
                {saving ? "Ukládám…" : "Uložit"}
              </Button>
            )}
          </div>
        </form>

        {!isNew && canFull && <PhotoGallery vykupId={id} />}
      </div>
    </AdminShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="mb-1.5 block text-sm">{label}</Label>
      {children}
    </div>
  );
}

function daysSince(iso: string): number {
  const start = new Date(iso).getTime();
  if (Number.isNaN(start)) return 0;
  return Math.max(0, Math.floor((Date.now() - start) / 86_400_000));
}

type ContractFields = {
  seller_name: string;
  seller_ico: string;
  seller_address: string;
  seller_id_doc: string;
  seller_contact: string;
  seller_bank: string;
  vehicle_name: string;
  rok_vyroby: string;
  vin: string;
  spz: string;
  tp: string;
  barva: string;
  palivo: string;
  first_registration: string;
  km: string;
  keys: string;
  price: string;
  price_words: string;
  payment_account: string;
  payment_due: string;
  defects: string;
  place: string;
  contract_date: string;
};

const CONTRACT_GROUPS: {
  title: string;
  fields: { key: keyof ContractFields; label: string; required?: boolean; area?: boolean }[];
}[] = [
  {
    title: "Prodávající (klient)",
    fields: [
      { key: "seller_name", label: "Jméno a příjmení / firma", required: true },
      { key: "seller_ico", label: "Rodné číslo / IČO", required: true },
      { key: "seller_address", label: "Bydliště / sídlo", required: true },
      { key: "seller_id_doc", label: "Číslo OP / zápis v OR" },
      { key: "seller_contact", label: "Telefon / e-mail", required: true },
      { key: "seller_bank", label: "Bankovní spojení" },
    ],
  },
  {
    title: "Vozidlo",
    fields: [
      { key: "vehicle_name", label: "Značka a model", required: true },
      { key: "rok_vyroby", label: "Rok výroby", required: true },
      { key: "vin", label: "VIN", required: true },
      { key: "spz", label: "Registrační značka (SPZ)", required: true },
      { key: "tp", label: "Číslo technického průkazu", required: true },
      { key: "barva", label: "Barva" },
      { key: "palivo", label: "Palivo / motor" },
      { key: "first_registration", label: "Datum první registrace" },
      { key: "km", label: "Stav tachometru", required: true },
      { key: "keys", label: "Počet klíčů" },
    ],
  },
  {
    title: "Cena a platba",
    fields: [
      { key: "price", label: "Kupní cena (Kč)", required: true },
      { key: "price_words", label: "Cena slovy", required: true },
      { key: "payment_account", label: "Účet pro převod" },
      { key: "payment_due", label: "Splatnost (např. 5 dnů)" },
    ],
  },
  {
    title: "Ostatní",
    fields: [
      { key: "defects", label: "Známé vady / nehodová historie", area: true },
      { key: "place", label: "Místo podpisu", required: true },
      { key: "contract_date", label: "Datum smlouvy", required: true },
    ],
  },
];

function ContractPdfButton({ vykupId }: { vykupId: string }) {
  const generate = useServerFn(generateVykupContract);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<ContractFields | null>(null);

  async function openDialog() {
    setOpen(true);
    if (form) return;
    try {
      const v = await getVykup(vykupId);
      setForm({
        seller_name: v?.klient ?? "",
        seller_ico: "",
        seller_address: "",
        seller_id_doc: "",
        seller_contact: v?.telefon ?? "",
        seller_bank: "",
        vehicle_name: [v?.znacka, v?.model].filter(Boolean).join(" "),
        rok_vyroby: v?.rok_vyroby ? String(v.rok_vyroby) : "",
        vin: "",
        spz: "",
        tp: "",
        barva: v?.barva ?? "",
        palivo: "",
        first_registration: "",
        km: v?.pocet_km != null ? `${new Intl.NumberFormat("cs-CZ").format(v.pocet_km)} km` : "",
        keys: "",
        price: v?.vykoupeno_za != null ? String(v.vykoupeno_za) : "",
        price_words: v?.vykoupeno_za != null ? korunySlovy(Number(v.vykoupeno_za)) : "",
        payment_account: "",
        payment_due: "",
        defects: "",
        place: "Praha",
        contract_date: v?.datum_vykupu ?? new Date().toISOString().slice(0, 10),
      });
    } catch (e: any) {
      toast.error(e?.message || "Nepodařilo se načíst údaje");
      setOpen(false);
    }
  }

  const vinLookup = useServerFn(lookupVin);
  const [vinBusy, setVinBusy] = useState(false);
  async function fillFromVin() {
    if (!form) return;
    setVinBusy(true);
    window.__lovableEvents?.track?.("project.vin_lookup_started", {});
    try {
      const res = await vinLookup({ data: { vin: form.vin } });
      const filled = (
        ["vehicle_name", "rok_vyroby", "barva", "palivo", "first_registration", "tp"] as const
      ).filter((k) => Boolean(res[k])).length;
      window.__lovableEvents?.track?.("project.vin_lookup_succeeded", {
        source: res.source,
        fields_filled: filled,
      });
      setForm((prev) => {
        if (!prev) return prev;
        const next = { ...prev };
        (["vehicle_name", "rok_vyroby", "barva", "palivo", "first_registration", "tp"] as const).forEach(
          (k) => {
            const val = res[k];
            if (val) next[k] = val;
          },
        );
        return next;
      });
      toast.success(
        res.source === "registr"
          ? "Údaje načteny z registru vozidel ČR."
          : "Údaje načteny z mezinárodní databáze VIN — zkontrolujte je.",
      );
    } catch (e: any) {
      const msg = String(e?.message ?? "");
      const reason = msg.includes("17 znaků")
        ? "invalid_vin"
        : msg.includes("nepodařilo najít")
          ? "not_found"
          : msg.includes("nedostupná")
            ? "service_unavailable"
            : "other";
      window.__lovableEvents?.track?.("project.vin_lookup_failed", { reason });
      toast.error(e?.message || "Údaje k VIN se nepodařilo načíst.");
    } finally {
      setVinBusy(false);
    }
  }

  function updateField(key: keyof ContractFields, value: string) {
    setForm((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [key]: value } as ContractFields;
      if (key === "price") next.price_words = korunySlovy(parsePrice(value));
      return next;
    });
  }


  const missing = form
    ? CONTRACT_GROUPS.flatMap((g) => g.fields)
        .filter((f) => f.required && !String(form[f.key] ?? "").trim())
        .map((f) => f.label)
    : [];

  async function run(mode: "full" | "poa") {
    if (mode === "full" && !form) return;
    setBusy(true);
    try {
      const { base64, file_name } = await generate({
        data: { vykupId, overrides: form ?? undefined, mode },
      });
      const bin = atob(base64);
      const buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      const blob = new Blob([buf], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file_name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setOpen(false);
    } catch (e: any) {
      toast.error(e?.message || "Nepodařilo se vygenerovat PDF");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button type="button" variant="outline" onClick={openDialog}>
        <FileText className="mr-2 h-4 w-4" />
        Smlouva (PDF)
      </Button>
      <Button type="button" variant="outline" disabled={busy} onClick={() => run("poa")}>
        {busy ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <FileText className="mr-2 h-4 w-4" />
        )}
        Plná moc (PDF)
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Náhled kupní smlouvy</DialogTitle>
            <DialogDescription>
              Zkontrolujte a doplňte údaje. Prázdná pole se ve smlouvě vytisknou jako tečkovaná
              místa k ručnímu doplnění.
            </DialogDescription>
          </DialogHeader>

          {!form ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Načítám údaje…
            </div>
          ) : (
            <div className="space-y-5">
              <div
                className={cn(
                  "rounded-md border p-3 text-sm",
                  missing.length
                    ? "border-warning/30 bg-warning/10 text-warning-foreground"
                    : "border-success/30 bg-success/10 text-success",
                )}
              >
                {missing.length ? (
                  <>
                    <div className="mb-1 flex items-center gap-2 font-medium">
                      <AlertTriangle className="h-4 w-4" />
                      Chybí {missing.length} povinných údajů
                    </div>
                    <ul className="list-inside list-disc">
                      {missing.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <div className="font-medium">Všechny povinné údaje jsou vyplněné.</div>
                )}
              </div>

              {CONTRACT_GROUPS.map((g) => (
                <div key={g.title} className="space-y-3">
                  <div className="text-sm font-semibold">{g.title}</div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {g.fields.map((f) => {
                      const val = form[f.key] ?? "";
                      const isMissing = Boolean(f.required) && !String(val).trim();
                      return (
                        <div key={f.key} className={f.area ? "sm:col-span-2" : undefined}>
                          <Label className="mb-1.5 block text-sm">
                            {f.label}
                            {f.required && <span className="ml-1 text-destructive">*</span>}
                          </Label>
                          {f.area ? (
                            <Textarea
                              value={val}
                              rows={3}
                              onChange={(e) => updateField(f.key, e.target.value)}
                            />
                          ) : (
                            <Input
                              value={val}
                              className={isMissing ? "border-warning" : undefined}
                              onChange={(e) => updateField(f.key, e.target.value)}
                            />
                          )}
                          {f.key === "vin" && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              className="mt-1.5"
                              disabled={vinBusy || val.trim().length !== 17}
                              onClick={fillFromVin}
                            >
                              {vinBusy ? (
                                <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Search className="mr-2 h-3.5 w-3.5" />
                              )}
                              Načíst údaje podle VIN
                            </Button>
                          )}

                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Zavřít
            </Button>
            <Button type="button" onClick={() => run("full")} disabled={busy || !form}>
              {busy ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileText className="mr-2 h-4 w-4" />
              )}
              {missing.length ? "Přesto vygenerovat PDF" : "Vygenerovat PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}


function PhotoGallery({ vykupId }: { vykupId: string }) {
  const qc = useQueryClient();
  const list = useServerFn(listVykupPhotos);
  const record = useServerFn(recordVykupPhoto);
  const del = useServerFn(deleteVykupPhoto);
  const setDefect = useServerFn(updateVykupPhotoDefect);
  const getUrl = useServerFn(getVykupPhotoUrl);

  const { data } = useQuery({
    queryKey: ["vykup-photos", vykupId],
    queryFn: () => list({ data: { vykupId } }),
  });

  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const rows = data?.rows ?? [];

  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const p of rows) {
        if (thumbs[p.id]) continue;
        try {
          const { url } = await getUrl({ data: { id: p.id } });
          if (!cancelled) setThumbs((t) => ({ ...t, [p.id]: url }));
        } catch {
          // ignore
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows.map((r) => r.id).join(",")]);

  async function uploadFiles(files: FileList | File[]) {
    const arr = Array.from(files);
    if (!arr.length) return;
    setUploading(true);
    try {
      for (const file of arr) {
        if (!file.type.startsWith("image/")) {
          toast.error(`${file.name}: pouze obrázky`);
          continue;
        }
        const resized = await resizeImage(file, { maxWidth: 1920, maxHeight: 1920 });
        if (resized.size > 20 * 1024 * 1024) {
          toast.error(`${resized.name}: max 20 MB`);
          continue;
        }
        const ext = resized.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${vykupId}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("vykup-photos")
          .upload(path, resized, { contentType: resized.type });
        if (upErr) {
          toast.error(`${resized.name}: ${upErr.message}`);
          continue;
        }
        await record({
          data: {
            vykupId,
            file_name: resized.name,
            storage_path: path,
            size_bytes: resized.size,
            content_type: resized.type,
          },
        });
      }
      qc.invalidateQueries({ queryKey: ["vykup-photos", vykupId] });
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Smazat fotografii?")) return;
    try {
      await del({ data: { id } });
      setThumbs((t) => {
        const n = { ...t };
        delete n[id];
        return n;
      });
      qc.invalidateQueries({ queryKey: ["vykup-photos", vykupId] });
    } catch (e: any) {
      toast.error(e?.message || "Nepodařilo se smazat");
    }
  }

  async function toggleDefect(p: any) {
    try {
      await setDefect({
        data: { id: p.id, has_defect: !p.has_defect, defect_note: p.defect_note ?? null },
      });
      qc.invalidateQueries({ queryKey: ["vykup-photos", vykupId] });
    } catch (e: any) {
      toast.error(e?.message || "Nepodařilo se uložit");
    }
  }

  async function updateNote(p: any, note: string) {
    try {
      await setDefect({
        data: { id: p.id, has_defect: p.has_defect, defect_note: note || null },
      });
      qc.invalidateQueries({ queryKey: ["vykup-photos", vykupId] });
    } catch (e: any) {
      toast.error(e?.message || "Nepodařilo se uložit");
    }
  }

  return (
    <section className="mt-6 space-y-3 rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Fotogalerie vozu ({rows.length})
        </h2>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Upload className="mr-2 h-4 w-4" />
          )}
          Nahrát fotky
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) uploadFiles(e.target.files);
            if (inputRef.current) inputRef.current.value = "";
          }}
        />
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files?.length) uploadFiles(e.dataTransfer.files);
        }}
        className={cn(
          "rounded-lg border-2 border-dashed p-6 text-center text-sm text-muted-foreground transition-colors",
          dragOver ? "border-primary bg-primary/10" : "border-muted-foreground/20",
        )}
      >
        Přetáhněte fotografie sem nebo klikněte na „Nahrát fotky". Max 20 MB / soubor.
      </div>

      {rows.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {rows.map((p: any) => (
            <div
              key={p.id}
              className={cn(
                "group relative overflow-hidden rounded-lg border bg-muted",
                p.has_defect && "ring-2 ring-destructive",
              )}
            >
              <div className="aspect-square w-full bg-muted">
                {thumbs[p.id] ? (
                  <img
                    src={thumbs[p.id]}
                    alt={p.file_name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    Načítám…
                  </div>
                )}
              </div>
              {p.has_defect && (
                <div className="absolute left-2 top-2 flex items-center gap-1 rounded bg-destructive px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  <AlertTriangle className="h-3 w-3" /> VADA
                </div>
              )}
              <div className="absolute right-1 top-1 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                {thumbs[p.id] && (
                  <a
                    href={thumbs[p.id]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded bg-black/60 p-1 text-white hover:bg-black/80"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </a>
                )}
                <RequestDeleteButton
                  entityType="vykup_photos"
                  entityId={p.id}
                  entityLabel={`Fotka: ${p.file_name ?? ""}`}
                  size="icon"
                  className="h-6 w-6 rounded bg-black/60 p-1 text-white hover:bg-destructive"
                  title="Požádat o smazání fotky"
                />
              </div>
              <div className="space-y-1 p-2 text-xs">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={p.has_defect} onChange={() => toggleDefect(p)} />
                  <span>Označit jako vadu</span>
                </label>
                {p.has_defect && (
                  <Input
                    className="h-7 text-xs"
                    placeholder="Popis vady"
                    defaultValue={p.defect_note ?? ""}
                    onBlur={(e) => {
                      if ((e.target.value || "") !== (p.defect_note ?? ""))
                        updateNote(p, e.target.value);
                    }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
