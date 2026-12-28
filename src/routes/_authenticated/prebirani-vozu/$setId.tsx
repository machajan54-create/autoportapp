import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRightLeft, Camera, Check, ChevronLeft, ChevronRight, ExternalLink, ImageOff, Images, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { ListSkeleton } from "@/components/app/ListSkeleton";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteIntakePhoto, getVehicleIntake, moveIntakePhoto } from "@/lib/vehicle-intake.functions";
import { GENERAL_TIPS, INTAKE_GROUPS, INTAKE_STEPS, groupIntakePhotos, vehicleIntakeProgress, stepOfIntakeFile, type DrivePhoto, type IntakeStep } from "@/lib/vehicle-intake";
import { fetchIntakePreviewUrl, toJpeg, uploadIntakePhoto } from "@/lib/vehicle-intake-capture";
import { cn } from "@/lib/utils";

const setOptions = (id: string) => queryOptions({
  queryKey: ["vehicle-intake", id],
  queryFn: async () => {
    const result = await getVehicleIntake({ data: { id } });
    if (!result.set) throw notFound();
    return { ...result, set: result.set };
  },
});
const message = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

export const Route = createFileRoute("/_authenticated/prebirani-vozu/$setId")({
  head: () => ({ meta: [
    { title: "Převzetí vozu | Autoport" },
    { name: "description", content: "Průvodce focením při převzetí vozu a kontrola fotek na Google Disku." },
    { property: "og:title", content: "Převzetí vozu | Autoport" },
    { property: "og:description", content: "Základní fotky, poškození a přepravní list." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.setId)) throw notFound();
    await context.queryClient.ensureQueryData(setOptions(params.setId));
  },
  pendingComponent: () => <div className="p-6"><ListSkeleton /></div>,
  errorComponent: () => <AdminShell><div role="alert" className="p-6 text-destructive">Převzetí se nepodařilo načíst. Zkontrolujte přístup a obnovte stránku.</div></AdminShell>,
  notFoundComponent: () => <AdminShell><div className="p-6"><p className="font-semibold">Převzetí nebylo nalezeno.</p><Link to="/prebirani-vozu" className="mt-2 inline-block text-sm text-primary underline">Zpět na seznam</Link></div></AdminShell>,
  component: () => <AdminShell><VehicleIntakePage /></AdminShell>,
});

function VehicleIntakePage() {
  const { setId } = Route.useParams();
  const { data } = useSuspenseQuery(setOptions(setId));
  const qc = useQueryClient();
  const remove = useServerFn(deleteIntakePhoto);
  const move = useServerFn(moveIntakePhoto);
  const camera = useRef<HTMLInputElement>(null);
  const wizardCard = useRef<HTMLElement>(null);
  const target = useRef<IntakeStep | null>(null);
  const { byStep, unsorted } = groupIntakePhotos(data.files);
  const progress = vehicleIntakeProgress(data.files.map((file) => file.name));
  const firstOpen = INTAKE_STEPS.findIndex((step) => step.required && !byStep[step.key]?.length);
  const [tab, setTab] = useState(progress.status === "hotovo" ? "review" : "wizard");
  const [index, setIndex] = useState(firstOpen < 0 ? 0 : firstOpen);
  const [uploading, setUploading] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<DrivePhoto | null>(null);
  const [moving, setMoving] = useState<DrivePhoto | null>(null);
  const [moveTo, setMoveTo] = useState("");
  const [viewing, setViewing] = useState<DrivePhoto | null>(null);
  const step = INTAKE_STEPS[index] ?? INTAKE_STEPS[0]!;
  const stepFiles = byStep[step.key] ?? [];
  const last = index === INTAKE_STEPS.length - 1;

  function apply(result: { files: DrivePhoto[]; status: "rozpracovano" | "hotovo" }) {
    qc.setQueryData(setOptions(setId).queryKey, (old) => (old ? { ...old, files: result.files, set: { ...old.set, status: result.status } } : old));
    void qc.invalidateQueries({ queryKey: ["vehicle-intakes"] });
  }
  function shoot(forStep: IntakeStep) {
    target.current = forStep;
    camera.current?.click();
  }
  async function onPicked(file: File | undefined) {
    const forStep = target.current;
    if (camera.current) camera.current.value = "";
    if (!file || !forStep) return;
    setUploading(forStep.key);
    try {
      const blob = await toJpeg(file, 2560, 0.85);
      const result = await uploadIntakePhoto(setId, forStep.key, blob);
      qc.setQueryData(["vehicle-intake-preview", setId, result.uploadedId, 400], URL.createObjectURL(blob));
      apply(result);
      toast.success(`Uloženo na Disk: ${forStep.title}`);
      if (tab === "wizard" && !forStep.multi && forStep.key === step.key && !last) {
        setIndex(index + 1);
        // Na telefonu musí být po automatickém přepnutí vidět název a návod dalšího pohledu.
        requestAnimationFrame(() => wizardCard.current?.scrollIntoView({ block: "start" }));
      }
    } catch (error) { toast.error(message(error, "Fotku se nepodařilo nahrát.")); }
    finally { setUploading(null); }
  }
  async function confirmDelete() {
    if (!removing) return;
    setBusy(true);
    try { apply(await remove({ data: { setId, fileId: removing.id } })); setRemoving(null); toast.success("Fotka je v koši Google Disku."); }
    catch (error) { toast.error(message(error, "Fotku se nepodařilo smazat.")); }
    finally { setBusy(false); }
  }
  async function confirmMove() {
    if (!moving || !moveTo) return;
    setBusy(true);
    try { apply(await move({ data: { setId, fileId: moving.id, step: moveTo } })); setMoving(null); toast.success("Fotka byla přesunuta."); }
    catch (error) { toast.error(message(error, "Fotku se nepodařilo přesunout.")); }
    finally { setBusy(false); }
  }

  const tileActions = (file: DrivePhoto, forStep: IntakeStep | null) => <div className="flex justify-end gap-0.5">
    {forStep && !forStep.multi && <Button size="icon" variant="ghost" className="h-9 w-9" aria-label={`Přefotit: ${forStep.title}`} title="Přefotit" disabled={!!uploading} onClick={() => shoot(forStep)}><Camera className="h-4 w-4" /></Button>}
    <Button size="icon" variant="ghost" className="h-9 w-9" aria-label={`Přesunout fotku ${file.name}`} title="Přesunout na jiný krok" onClick={() => { setMoveTo(""); setMoving(file); }}><ArrowRightLeft className="h-4 w-4" /></Button>
    <Button size="icon" variant="ghost" className="h-9 w-9" aria-label={`Smazat fotku ${file.name}`} title="Smazat" onClick={() => setRemoving(file)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
  </div>;

  return <div className="mx-auto max-w-5xl p-4 md:p-6">
    <Link to="/prebirani-vozu" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Všechna převzetí</Link>
    <div className="mb-5 grid grid-cols-1 gap-3 sm:flex sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="truncate font-mono text-xl font-bold tracking-wide sm:text-2xl">{data.set.vin}</h1>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {data.set.model && <span>{data.set.model}</span>}
          <StatusBadge tone={progress.status === "hotovo" ? "success" : "warning"}>{progress.status === "hotovo" ? "Hotovo" : "Rozpracováno"}</StatusBadge>
          <span>{progress.count} fotek</span>
        </div>
      </div>
      <Button asChild variant="outline"><a href={`https://drive.google.com/drive/folders/${data.set.folderId}`} target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Otevřít složku na Disku</a></Button>
    </div>
    <div className="mb-5">
      <div className="mb-1.5 flex justify-between text-sm"><span className="text-muted-foreground">Povinné fotky</span><span className="font-medium tabular-nums">{progress.requiredDone} / {progress.requiredTotal}</span></div>
      <Progress value={(progress.requiredDone / progress.requiredTotal) * 100} aria-label="Povinné fotky" />
    </div>
    <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" tabIndex={-1} aria-hidden="true" onChange={(e) => onPicked(e.target.files?.[0])} />

    <Tabs value={tab} onValueChange={setTab}>
      <TabsList className="mb-5"><TabsTrigger value="wizard"><Camera className="mr-2 h-4 w-4" />Průvodce</TabsTrigger><TabsTrigger value="review"><Images className="mr-2 h-4 w-4" />Kontrola</TabsTrigger></TabsList>

      <TabsContent value="wizard">
        <nav aria-label="Kroky převzetí" className="mb-4 flex gap-1.5 overflow-x-auto pb-2">{INTAKE_STEPS.map((item, i) => {
          const done = !!byStep[item.key]?.length;
          return <button key={item.key} type="button" onClick={() => setIndex(i)} aria-label={`Krok ${i + 1}: ${item.title}${done ? " (vyfoceno)" : ""}`} aria-current={i === index ? "step" : undefined}
            className={cn("flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full border px-2 text-xs font-semibold tabular-nums outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
              i === index ? "border-primary bg-primary text-primary-foreground" : done ? "border-success/40 bg-success/15 text-success" : item.required ? "bg-card text-foreground" : "border-dashed bg-card text-muted-foreground")}>
            {done && i !== index ? <Check className="h-4 w-4" /> : i + 1}
          </button>;
        })}</nav>
        <section ref={wizardCard} className="scroll-mt-20 rounded-xl border bg-card p-4 shadow-card sm:scroll-mt-6 sm:p-6">
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{step.group} · krok {index + 1} z {INTAKE_STEPS.length}{step.required ? "" : " · nepovinné"}</p>
              <h2 className="mt-1 text-xl font-bold">{step.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{step.tip}</p>
              {step.angle !== undefined && <StandHere angle={step.angle} />}
              <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">{GENERAL_TIPS}</p>
            </div>
            <div className="min-w-0">
              {step.multi ? (stepFiles.length ? <div className="grid grid-cols-3 gap-2">{stepFiles.map((file) => <button key={file.id} type="button" className="overflow-hidden rounded-md border" onClick={() => setViewing(file)} aria-label={`Zvětšit fotku ${file.name}`}><Preview setId={setId} file={file} size={400} /></button>)}</div> : <Placeholder text="Zatím bez fotek" />)
                : stepFiles[0] ? <button type="button" className="block w-full overflow-hidden rounded-lg border" onClick={() => setViewing(stepFiles[0] ?? null)} aria-label="Zvětšit fotku"><Preview setId={setId} file={stepFiles[0]} size={400} /></button> : <Placeholder text="Zatím nevyfoceno" />}
              <Button size="lg" className="mt-3 h-14 w-full text-base" disabled={!!uploading} onClick={() => shoot(step)}>
                {uploading === step.key ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" />Nahrávám na Disk…</> : <><Camera className="mr-2 h-5 w-5" />{step.multi ? "Přidat fotku" : stepFiles.length ? "Přefotit" : "Vyfotit"}</>}
              </Button>
            </div>
          </div>
          <div className="mt-5 flex items-center justify-between gap-2 border-t pt-4">
            <Button variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}><ChevronLeft className="mr-1 h-4 w-4" />Zpět</Button>
            {last ? <Button onClick={() => setTab("review")}>Ke kontrole<ChevronRight className="ml-1 h-4 w-4" /></Button>
              : <Button variant={stepFiles.length ? "default" : "outline"} onClick={() => setIndex(index + 1)}>{stepFiles.length || step.multi ? "Další" : "Přeskočit"}<ChevronRight className="ml-1 h-4 w-4" /></Button>}
          </div>
        </section>
      </TabsContent>

      <TabsContent value="review" className="space-y-8">
        {progress.missing.length > 0 && <p role="status" className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">Chybí povinné fotky: {progress.missing.map((item) => item.title).join(", ")}.</p>}
        {INTAKE_GROUPS.map((group) => <section key={group}>
          <h2 className="mb-3 text-lg font-semibold">{group}</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{INTAKE_STEPS.filter((item) => item.group === group).flatMap((item) => {
            const files = byStep[item.key] ?? [];
            const label = <p className="min-w-0 truncate text-xs font-medium" title={item.title}><span className="mr-1 font-mono text-muted-foreground">{item.prefix}</span>{item.title}</p>;
            const add = <li key={`${item.key}-add`} className="rounded-lg border border-dashed bg-card p-2">
              <button type="button" disabled={!!uploading} onClick={() => shoot(item)} className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 rounded-md bg-muted/50 text-sm text-muted-foreground hover:bg-muted disabled:opacity-50" aria-label={`${item.multi ? "Přidat fotku" : "Vyfotit"}: ${item.title}`}>
                {uploading === item.key ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}{item.multi ? "Přidat" : item.required ? "Chybí – vyfotit" : "Vyfotit"}
              </button>
              <div className="mt-2">{label}</div>
            </li>;
            const tiles = files.map((file) => <li key={file.id} className="rounded-lg border bg-card p-2">
              <button type="button" className="block w-full overflow-hidden rounded-md" onClick={() => setViewing(file)} aria-label={`Zvětšit: ${item.title}`}><Preview setId={setId} file={file} size={400} /></button>
              <div className="mt-2">{label}</div>{tileActions(file, item)}
            </li>);
            return item.multi ? [...tiles, add] : files.length ? tiles : [add];
          })}</ul>
        </section>)}
        {unsorted.length > 0 && <section>
          <h2 className="mb-1 text-lg font-semibold">Nezařazené</h2>
          <p className="mb-3 text-sm text-muted-foreground">Fotky, které ve složce na Disku nemají název z průvodce. Přesunutím je přiřadíte ke kroku.</p>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{unsorted.map((file) => <li key={file.id} className="rounded-lg border bg-card p-2">
            <button type="button" className="block w-full overflow-hidden rounded-md" onClick={() => setViewing(file)} aria-label={`Zvětšit ${file.name}`}><Preview setId={setId} file={file} size={400} /></button>
            <p className="mt-2 truncate text-xs font-medium" title={file.name}>{file.name}</p>{tileActions(file, null)}
          </li>)}</ul>
        </section>}
      </TabsContent>
    </Tabs>

    <Dialog open={!!viewing} onOpenChange={(open) => !open && setViewing(null)}><DialogContent className="max-w-4xl">
      <DialogHeader><DialogTitle>{viewing ? (stepOfIntakeFile(viewing.name)?.title ?? viewing.name) : ""}</DialogTitle><DialogDescription className="font-mono text-xs">{viewing?.name}</DialogDescription></DialogHeader>
      {viewing && <Preview setId={setId} file={viewing} size={1600} contain />}
    </DialogContent></Dialog>
    <Dialog open={!!removing} onOpenChange={(open) => !open && setRemoving(null)}><DialogContent>
      <DialogHeader><DialogTitle>Smazat fotku?</DialogTitle><DialogDescription>Fotka se přesune do koše Google Disku, odkud ji lze 30 dní obnovit.</DialogDescription></DialogHeader>
      <DialogFooter><Button variant="outline" onClick={() => setRemoving(null)}>Zrušit</Button><Button variant="destructive" disabled={busy} onClick={confirmDelete}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Smazat</Button></DialogFooter>
    </DialogContent></Dialog>
    <Dialog open={!!moving} onOpenChange={(open) => !open && setMoving(null)}><DialogContent>
      <DialogHeader><DialogTitle>Přesunout fotku</DialogTitle><DialogDescription>Jednofotkový krok musí být před přesunem prázdný. Fotku v něm nejprve přesuňte nebo smažte.</DialogDescription></DialogHeader>
      <div><Label>Nový krok</Label><Select value={moveTo} onValueChange={setMoveTo}><SelectTrigger aria-label="Nový krok" className="mt-1"><SelectValue placeholder="Vyberte krok" /></SelectTrigger><SelectContent>{INTAKE_STEPS.map((item) => <SelectItem key={item.key} value={item.key}>{item.prefix} – {item.title}</SelectItem>)}</SelectContent></Select></div>
      <DialogFooter><Button variant="outline" onClick={() => setMoving(null)}>Zrušit</Button><Button disabled={busy || !moveTo} onClick={confirmMove}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Přesunout</Button></DialogFooter>
    </DialogContent></Dialog>
  </div>;
}

function Placeholder({ text }: { text: string }) {
  return <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/40 text-sm text-muted-foreground"><ImageOff className="h-6 w-6" />{text}</div>;
}

/** Náhled se načítá přímo z Google Disku, v aplikaci se neukládá. */
function Preview({ setId, file, size, contain }: { setId: string; file: DrivePhoto; size: 400 | 1600; contain?: boolean }) {
  const query = useQuery({ queryKey: ["vehicle-intake-preview", setId, file.id, size], queryFn: () => fetchIntakePreviewUrl(setId, file.id, size), staleTime: Infinity, gcTime: Infinity, retry: 1 });
  const box = contain ? "max-h-[70vh] w-full object-contain" : "aspect-[4/3] w-full object-cover";
  if (query.data) return <img src={query.data} alt={stepOfIntakeFile(file.name)?.title ?? file.name} loading="lazy" className={cn(box, "bg-muted")} />;
  return <div className={cn("flex aspect-[4/3] w-full items-center justify-center bg-muted text-xs text-muted-foreground", !query.isError && "animate-pulse")}>{query.isError ? "Náhled nejde načíst" : "Načítám…"}</div>;
}

/** Pohled shora: kde stát vůči vozu. */
function StandHere({ angle }: { angle: number }) {
  const rad = (angle * Math.PI) / 180;
  const x = 60 + 46 * Math.sin(rad);
  const y = 60 - 46 * Math.cos(rad);
  return <div className="mt-4 flex items-center gap-3">
    <svg viewBox="0 0 120 120" className="h-24 w-24 shrink-0" role="img" aria-label="Kde stát vůči vozu při pohledu shora">
      <rect x="44" y="28" width="32" height="64" rx="11" className="fill-muted stroke-border" strokeWidth="2" />
      <rect x="49" y="40" width="22" height="11" rx="3" className="fill-background stroke-border" strokeWidth="1.5" />
      <rect x="50" y="74" width="20" height="8" rx="3" className="fill-background stroke-border" strokeWidth="1.5" />
      <line x1={x} y1={y} x2={60 + 30 * Math.sin(rad)} y2={60 - 30 * Math.cos(rad)} className="stroke-primary" strokeWidth="2" strokeDasharray="3 3" />
      <circle cx={x} cy={y} r="7" className="fill-primary" />
    </svg>
    <p className="text-xs text-muted-foreground">Pohled shora, předek vozu je nahoře. Barevný bod ukazuje, kde stát.</p>
  </div>;
}
