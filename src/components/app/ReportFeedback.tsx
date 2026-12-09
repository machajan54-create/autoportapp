import { useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MessageSquarePlus, Bug, Lightbulb, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { createDefect } from "@/lib/defects.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function ReportFeedback() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const create = useServerFn(createDefect);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState("bug");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setError("");
    setSending(true);
    try {
      await create({ data: {
        title: `${kind === "bug" ? "[Chyba aplikace]" : "[Nápad na vylepšení]"} ${title.trim()}`,
        description: `${description.trim()}\n\nStránka aplikace: ${pathname}`,
        priority: kind === "bug" ? "medium" : "low",
        photos: [],
      } });
      void queryClient.invalidateQueries({ queryKey: ["defects"] });
      setOpen(false);
      setTitle("");
      setDescription("");
      toast.success("Hlášení bylo odesláno. Najdete ho v Závadách.");
    } catch {
      setError("Hlášení se nepodařilo odeslat. Zkuste to znovu, vyplněný text zůstává zachován.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!sending) { setOpen(value); setError(""); } }}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="h-10 w-10 p-0 md:w-auto md:px-3" aria-label="Nahlásit chybu / nápad na vylepšení" title="Nahlásit chybu / nápad na vylepšení">
          <MessageSquarePlus className="h-5 w-5 shrink-0" />
          <span className="hidden md:inline">Nahlásit chybu / nápad</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg" onEscapeKeyDown={(event) => { if (sending) event.preventDefault(); }} onPointerDownOutside={(event) => { if (sending) event.preventDefault(); }}>
        <DialogHeader>
          <DialogTitle>Nahlásit chybu / nápad na vylepšení</DialogTitle>
          <DialogDescription>Hlášení dostanou administrátoři a jeho stav najdete v Závadách.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Tabs value={kind} onValueChange={setKind}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="bug" disabled={sending}><Bug className="mr-2 h-4 w-4" />Chyba</TabsTrigger>
              <TabsTrigger value="idea" disabled={sending}><Lightbulb className="mr-2 h-4 w-4" />Nápad na vylepšení</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="space-y-2">
            <Label htmlFor="feedback-title">Název *</Label>
            <Input id="feedback-title" required maxLength={175} value={title} disabled={sending} onChange={(event) => setTitle(event.target.value)} placeholder={kind === "bug" ? "Co nefunguje?" : "Co byste chtěli zlepšit?"} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="feedback-description">Popis *</Label>
            <Textarea id="feedback-description" required maxLength={3500} rows={5} value={description} disabled={sending} onChange={(event) => setDescription(event.target.value)} placeholder={kind === "bug" ? "Co jste udělali, co se stalo a co jste očekávali?" : "Popište svůj nápad a v čem vám pomůže…"} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={sending} onClick={() => setOpen(false)}>Zrušit</Button>
            <Button type="submit" disabled={sending || !title.trim() || !description.trim()}>
              {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              {sending ? "Odesílám…" : "Odeslat hlášení"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}