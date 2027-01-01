import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ShieldCheck,
  ShieldOff,
  Loader2,
  Copy,
  KeyRound,
  Smartphone,
  TriangleAlert,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/zabezpeceni")({
  head: () => ({
    meta: [
      { title: "Zabezpečení | Autoport APP" },
      {
        name: "description",
        content: "Zapněte si dvoufázové ověření kódem z autentizační aplikace.",
      },
      { property: "og:title", content: "Zabezpečení | Autoport APP" },
      {
        property: "og:description",
        content: "Zapněte si dvoufázové ověření kódem z autentizační aplikace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SecurityPage,
});

type Factor = {
  id: string;
  friendly_name?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

const FACTOR_NAME = "Autoport APP";

function SecurityPage() {
  const [factors, setFactors] = useState<Factor[] | null>(null);
  const [busy, setBusy] = useState(false);

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"qr" | "code">("qr");
  const [factorId, setFactorId] = useState("");
  const [secret, setSecret] = useState("");
  const [qr, setQr] = useState("");
  const [code, setCode] = useState("");

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.mfa.listFactors();
    setFactors(data?.totp ?? []);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const enabled = (factors ?? []).some((f) => f.status === "verified");
  const activeFactor = (factors ?? []).find((f) => f.status === "verified");

  async function startSetup() {
    setBusy(true);
    setStep("qr");
    setCode("");
    setQr("");
    setSecret("");

    // Stará nedokončená nastavení překážejí v novém, proto je předem smažeme.
    const { data: existing } = await supabase.auth.mfa.listFactors();
    for (const f of existing?.totp ?? []) {
      if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }

    const en = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: FACTOR_NAME });
    setBusy(false);
    if (en.error || !en.data?.totp) {
      return toast.error("Nastavení se nepodařilo připravit. Zkuste to znovu.");
    }
    setFactorId(en.data.id);
    setSecret(en.data.totp.secret);
    try {
      const QRCode = (await import("qrcode")).default;
      setQr(
        await QRCode.toDataURL(en.data.totp.uri, {
          margin: 1,
          width: 260,
          color: { dark: "#0B0F17", light: "#FFFFFF" },
        }),
      );
    } catch {
      return toast.error("Obrázek k naskenování se nepodařilo vytvořit. Použijte tajný klíč.");
    }
    setOpen(true);
  }

  async function finishSetup(e: React.FormEvent) {
    e.preventDefault();
    const clean = code.replace(/\D/g, "");
    if (clean.length !== 6) return toast.error("Zadejte šestimístný kód.");
    setBusy(true);
    const ch = await supabase.auth.mfa.challenge({ factorId });
    if (ch.error || !ch.data) {
      setBusy(false);
      return toast.error("Kód se nepodařilo zkontrolovat. Zkuste to znovu.");
    }
    const vf = await supabase.auth.mfa.verify({
      factorId,
      challengeId: ch.data.id,
      code: clean,
    });
    setBusy(false);
    if (vf.error) {
      return toast.error(
        "Kód neplatí. Zkontrolujte, že máte v telefonu správný čas a že kód ještě nevypršel.",
      );
    }
    setOpen(false);
    await refresh();
    toast.success("Dvoufázové ověření je zapnuté.");
  }

  async function disable() {
    if (!activeFactor) return;
    setBusy(true);
    const res = await supabase.auth.mfa.unenroll({ factorId: activeFactor.id });
    setBusy(false);
    if (res.error) {
      return toast.error(
        "Dvoufázové ověření jde vypnout jen po přihlášení kódem. Odhlaste se a přihlaste znovu s kódem.",
      );
    }
    await refresh();
    toast.success("Dvoufázové ověření je vypnuté.");
  }

  async function copySecret() {
    try {
      await navigator.clipboard.writeText(secret);
      toast.success("Tajný klíč zkopírován.");
    } catch {
      toast.error("Klíč se nepodařilo zkopírovat. Přepište ho ručně.");
    }
  }

  return (
    <AdminShell>
      <PageHeader
        title="Zabezpečení"
        description="Přidejte k heslu druhý krok: šestimístný kód z telefonu."
      />

      <Card className="border-border bg-card p-5 shadow-card md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-xl bg-primary/10 p-2.5 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-foreground">
                  Dvoufázové ověření
                </h2>
                <span
                  className={
                    enabled
                      ? "rounded-md border border-success/30 bg-success/10 px-2 py-0.5 text-xs font-medium text-success-foreground"
                      : "rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                  }
                >
                  {enabled ? "Zapnuto" : "Vypnuto"}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Při přihlášení se aplikace kromě hesla zeptá i na šestimístný kód z autentizační aplikace.
                I kdyby někdo znal vaše heslo, do účtu se bez telefonu nedostane.
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Aplikaci nainstalujte do telefonu, který nosíte u sebe: Google Authenticator,
                Authy, 1Password nebo Microsoft Authenticator.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {enabled ? (
              <Button
                variant="outline"
                onClick={disable}
                disabled={busy}
                className="min-h-10 text-destructive hover:text-destructive"
              >
                {busy ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <ShieldOff className="mr-2 h-4 w-4" />
                )}
                Vypnout
              </Button>
            ) : (
              <Button onClick={startSetup} disabled={busy} className="min-h-10">
                {busy ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="mr-2 h-4 w-4" />
                )}
                Zapnout dvoufázové ověření
              </Button>
            )}
          </div>
        </div>

        {enabled ? (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-success/25 bg-success/5 px-4 py-3 text-sm text-success-foreground">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Kód se od vás bude chtít pokaždé, když se přihlásíte nově. Když telefon ztratíte,
              vypne vám ověření administrátor v seznamu uživatelů.
            </span>
          </div>
        ) : null}
      </Card>

      <Dialog open={open} onOpenChange={(v) => !busy && setOpen(v)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {step === "qr" ? "Naskenujte kód v telefonu" : "Zadejte kód z aplikace"}
            </DialogTitle>
            <DialogDescription>
              {step === "qr"
                ? "Otevřete autentizační aplikaci, zvolte „Přidat účet“ a naskenujte obrázek."
                : "Přepište šestimístný kód, který se právě zobrazuje v aplikaci."}
            </DialogDescription>
          </DialogHeader>

          {step === "qr" ? (
            <div className="space-y-4">
              <div className="flex justify-center">
                {qr ? (
                  <img
                    src={qr}
                    alt="Kód k naskenování"
                    className="h-56 w-56 rounded-xl border border-border bg-white p-2"
                  />
                ) : (
                  <div className="flex h-56 w-56 items-center justify-center rounded-xl border border-border bg-muted">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                )}
              </div>

              <div>
                <Label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Nemůžete naskenovat? zadejte klíč ručně
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={secret}
                    className="h-10 rounded-lg border-input bg-muted/40 font-mono text-sm text-foreground"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={copySecret}
                    aria-label="Kopírovat tajný klíč"
                    className="h-10 w-10 shrink-0 rounded-lg"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2.5 text-xs text-warning-foreground">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Telefon s nastaveným kódem je jediný způsob, jak se pak do účtu dostanete.
                  Ztratíte-li ho, ozvěte se administrátorovi.
                </span>
              </div>

              <DialogFooter>
                <Button type="button" onClick={() => setStep("code")} className="min-h-10">
                  Mám kód v telefonu
                  <KeyRound className="ml-2 h-4 w-4" />
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={finishSetup} className="space-y-4">
              <div>
                <Label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Šestimístný kód
                </Label>
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  maxLength={6}
                  autoFocus
                  className="h-12 rounded-xl border-input bg-muted/40 text-center font-mono text-xl tracking-[0.4em] text-foreground placeholder:text-muted-foreground focus-visible:border-primary/60 focus-visible:ring-primary/30"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                />
              </div>
              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep("qr")}
                  disabled={busy}
                  className="min-h-10"
                >
                  Zpět
                </Button>
                <Button type="submit" disabled={busy || code.length !== 6} className="min-h-10">
                  {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Zapnout ověření
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
