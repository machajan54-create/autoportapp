import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { Camera, FolderOpen, Loader2, Plus, ScanLine, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { ListSkeleton } from "@/components/app/ListSkeleton";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getMyAccess } from "@/lib/claims.functions";
import { createPhotoSet, deletePhotoSet, listPhotoRootFolders, listPhotoSets, readVin, savePhotoRoot } from "@/lib/photos.functions";
import { normalizeVin, vinError } from "@/lib/photos";
import { blobToDataUrl, toJpeg } from "@/lib/photo-capture";

const accessOptions = queryOptions({ queryKey: ["my-access"], queryFn: () => getMyAccess({}) });
const setsOptions = queryOptions({ queryKey: ["photo-sets"], queryFn: () => listPhotoSets({}) });
const message = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

export const Route = createFileRoute("/_authenticated/fotky/")({
  head: () => ({ meta: [
    { title: "Fotky | Autoport" },
    { name: "description", content: "Focení vozů krok za krokem přímo do složek na Google Disku." },
    { property: "og:title", content: "Fotky | Autoport" },
    { property: "og:description", content: "Průvodce prodejními fotkami vozů s ukládáním na Google Disk." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  loader: async ({ context }) => {
    const access = await context.queryClient.ensureQueryData(accessOptions);
    if (access.isAdmin || access.modules.includes("photos")) await context.queryClient.ensureQueryData(setsOptions);
  },
  pendingComponent: () => <div className="p-6"><ListSkeleton /></div>,
  errorComponent: () => <AdminShell><div role="alert" className="p-6 text-destructive">Fotky se nepodařilo načíst. Zkontrolujte přístup a obnovte stránku.</div></AdminShell>,
  notFoundComponent: () => <AdminShell><div className="p-6">Stránka nebyla nalezena.</div></AdminShell>,
  component: PhotosPage,
});

function PhotosPage() {
  const { data: access } = useSuspenseQuery(accessOptions);
  const allowed = !!access.isAdmin || access.modules.includes("photos");
  return <AdminShell>{allowed ? <PhotoSets /> : <div className="p-6"><EmptyState icon={Camera} title="Nemáte přístup k modulu Fotky" description="Požádejte administrátora o přidělení přístupu." /></div>}</AdminShell>;
}

function PhotoSets() {
  const { data } = useSuspenseQuery(setsOptions);
  const qc = useQueryClient();
  const remove = useServerFn(deletePhotoSet);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [choosingFolder, setChoosingFolder] = useState(false);
  const [removing, setRemoving] = useState<{ id: string; vin: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const term = search.trim().toLowerCase();
  const sets = data.sets.filter((set) => !term || set.vin.toLowerCase().includes(term) || (set.model ?? "").toLowerCase().includes(term));

  async function confirmDelete() {
    if (!removing) return;
    setBusy(true);
    try {
      await remove({ data: { id: removing.id } });
      await qc.invalidateQueries({ queryKey: ["photo-sets"] });
      setRemoving(null);
      toast.success("Focení bylo odebráno. Složka na Google Disku zůstala.");
    } catch (error) { toast.error(message(error, "Smazání se nepodařilo.")); }
    finally { setBusy(false); }
  }

  return <div className="mx-auto max-w-5xl p-4 md:p-6">
    <PageHeader title="Fotky" description="Fotky se ukládají jen na Google Disk. Tady je třídíte a kontrolujete." actions={<>
      {data.isAdmin && <Button variant="outline" onClick={() => setChoosingFolder(true)}><FolderOpen className="mr-2 h-4 w-4" />Složka na Disku</Button>}
      <Button onClick={() => setCreating(true)} disabled={!data.rootFolderName}><Plus className="mr-2 h-4 w-4" />Nové focení</Button>
    </>} />
    {!data.rootFolderName ? <EmptyState icon={FolderOpen} title="Nejdřív vyberte složku na Google Disku"
      description={data.isAdmin ? "Do této složky se budou zakládat složky jednotlivých vozů." : "Složku, kam se bude fotit, musí vybrat administrátor."}
      action={data.isAdmin ? <Button onClick={() => setChoosingFolder(true)}>Vybrat složku</Button> : undefined} /> : <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 basis-56"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Hledat podle VIN nebo modelu" placeholder="Hledat podle VIN nebo modelu…" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <p className="text-sm text-muted-foreground">Fotí se do složky <strong className="text-foreground">{data.rootFolderName}</strong></p>
      </div>
      {!sets.length ? <EmptyState icon={Camera} title={data.sets.length ? "Žádné focení neodpovídá hledání" : "Zatím žádné focení"} description={data.sets.length ? undefined : "Začněte tlačítkem Nové focení a zadejte VIN vozu."} /> :
        <ul className="divide-y rounded-lg border bg-card">{sets.map((set) => <li key={set.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 sm:p-4">
          <Link to="/fotky/$setId" params={{ setId: set.id }} className="min-w-0 rounded-md outline-hidden focus-visible:ring-3 focus-visible:ring-ring">
            <p className="truncate font-mono text-sm font-semibold tracking-wide">{set.vin}</p>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">{[set.model, `${set.photo_count} fotek`, set.author, new Date(set.created_at).toLocaleDateString("cs-CZ")].filter(Boolean).join(" · ")}</p>
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            <StatusBadge tone={set.status === "hotovo" ? "success" : "warning"}>{set.status === "hotovo" ? "Hotovo" : "Rozfoceno"}</StatusBadge>
            {data.isAdmin && <Button size="icon" variant="ghost" aria-label={`Smazat focení ${set.vin}`} title="Smazat" onClick={() => setRemoving({ id: set.id, vin: set.vin })}><Trash2 className="h-4 w-4 text-destructive" /></Button>}
          </div>
        </li>)}</ul>}
    </>}
    {creating && <NewSetDialog onClose={() => setCreating(false)} />}
    {choosingFolder && <FolderDialog current={data.rootFolderName} onClose={() => setChoosingFolder(false)} />}
    <Dialog open={!!removing} onOpenChange={(open) => !open && setRemoving(null)}><DialogContent>
      <DialogHeader><DialogTitle>Smazat focení {removing?.vin}?</DialogTitle><DialogDescription>Záznam zmizí z aplikace. Složka s fotkami na Google Disku zůstane beze změny.</DialogDescription></DialogHeader>
      <DialogFooter><Button variant="outline" onClick={() => setRemoving(null)}>Zrušit</Button><Button variant="destructive" disabled={busy} onClick={confirmDelete}>Smazat</Button></DialogFooter>
    </DialogContent></Dialog>
  </div>;
}

function NewSetDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const create = useServerFn(createPhotoSet);
  const scan = useServerFn(readVin);
  const camera = useRef<HTMLInputElement>(null);
  const [vin, setVin] = useState("");
  const [model, setModel] = useState("");
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onScan(file: File | undefined) {
    if (!file) return;
    setScanning(true);
    setError(null);
    try {
      const image = await blobToDataUrl(await toJpeg(file, 1600, 0.8));
      const result = await scan({ data: { image } });
      if (result.vin) { setVin(result.vin); toast.success("VIN přečten. Zkontrolujte ho prosím."); }
      else setError(result.error);
    } catch (e) { setError(message(e, "VIN se nepodařilo přečíst.")); }
    finally { setScanning(false); if (camera.current) camera.current.value = ""; }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const clean = normalizeVin(vin);
    const problem = vinError(clean);
    if (problem) { setError(problem); return; }
    setSaving(true);
    setError(null);
    try {
      const result = await create({ data: { vin: clean, ...(model.trim() ? { model: model.trim() } : {}) } });
      await qc.invalidateQueries({ queryKey: ["photo-sets"] });
      if (result.existing) toast.info("Pro tento VIN už focení existuje, pokračujete v něm.");
      await navigate({ to: "/fotky/$setId", params: { setId: result.id } });
    } catch (e) { setError(message(e, "Focení se nepodařilo založit.")); setSaving(false); }
  }

  return <Dialog open onOpenChange={(open) => !open && onClose()}><DialogContent>
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader><DialogTitle>Nové focení</DialogTitle><DialogDescription>Podle VIN se na Google Disku založí složka, do které se bude fotit.</DialogDescription></DialogHeader>
      <div>
        <Label htmlFor="photo-vin">VIN</Label>
        <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input id="photo-vin" value={vin} onChange={(e) => { setVin(e.target.value.toUpperCase()); setError(null); }} maxLength={24} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="17 znaků" className="font-mono tracking-wide" />
          <Button type="button" variant="outline" disabled={scanning} onClick={() => camera.current?.click()}>{scanning ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ScanLine className="mr-2 h-4 w-4" />}{scanning ? "Čtu…" : "Načíst foťákem"}</Button>
        </div>
        <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" tabIndex={-1} aria-hidden="true" onChange={(e) => onScan(e.target.files?.[0])} />
        <p className="mt-1 text-xs text-muted-foreground">Namiřte foťák na štítek ve dveřích, VIN za čelním sklem nebo technický průkaz.</p>
      </div>
      <div><Label htmlFor="photo-model">Model (nepovinné)</Label><Input id="photo-model" className="mt-1" value={model} onChange={(e) => setModel(e.target.value)} maxLength={80} placeholder="např. C5 Aircross" /></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Zrušit</Button><Button type="submit" disabled={saving || scanning}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Založit složku a fotit</Button></DialogFooter>
    </form>
  </DialogContent></Dialog>;
}

function FolderDialog({ current, onClose }: { current: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const fetchFolders = useServerFn(listPhotoRootFolders);
  const save = useServerFn(savePhotoRoot);
  const [query, setQuery] = useState("");
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);
  const folders = useQuery({ queryKey: ["photo-root-folders", query], queryFn: () => fetchFolders({ data: query.trim() ? { query: query.trim() } : {} }) });

  async function choose(input: { folderId: string } | { newName: string }) {
    setBusy(true);
    try {
      const result = await save({ data: input });
      await qc.invalidateQueries({ queryKey: ["photo-sets"] });
      toast.success(`Fotit se bude do složky „${result.name}“.`);
      onClose();
    } catch (e) { toast.error(message(e, "Složku se nepodařilo nastavit.")); }
    finally { setBusy(false); }
  }

  return <Dialog open onOpenChange={(open) => !open && onClose()}><DialogContent>
    <DialogHeader><DialogTitle>Složka na Google Disku</DialogTitle><DialogDescription>{current ? `Teď se fotí do složky „${current}“. Změna platí jen pro nová focení.` : "Vyberte složku, do které se budou zakládat složky vozů."}</DialogDescription></DialogHeader>
    <div><Label htmlFor="folder-search">Najít složku</Label><Input id="folder-search" className="mt-1" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Název složky…" /></div>
    <div className="max-h-56 overflow-y-auto rounded-md border">
      {folders.isPending ? <p className="p-3 text-sm text-muted-foreground">Načítám složky…</p> : folders.isError ? <p role="alert" className="p-3 text-sm text-destructive">{folders.error.message}</p> :
        !folders.data.folders.length ? <p className="p-3 text-sm text-muted-foreground">Žádná složka nenalezena.</p> :
        <ul className="divide-y">{folders.data.folders.map((folder) => <li key={folder.id}><button type="button" disabled={busy} onClick={() => choose({ folderId: folder.id })} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50"><FolderOpen className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="min-w-0 truncate">{folder.name}</span></button></li>)}</ul>}
    </div>
    <form className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (newName.trim()) void choose({ newName: newName.trim() }); }}>
      <div><Label htmlFor="folder-new">Nebo založit novou</Label><Input id="folder-new" className="mt-1" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={80} placeholder="např. Fotky vozů" /></div>
      <Button type="submit" variant="outline" disabled={busy || !newName.trim()}>Založit a použít</Button>
    </form>
  </DialogContent></Dialog>;
}
