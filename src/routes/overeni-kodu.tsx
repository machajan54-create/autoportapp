import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import autoportLogo from "@/assets/autoport-logo.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { getMyAccess } from "@/lib/claims.functions";
import { hasSecondFactor } from "@/lib/mfa";
import { toast } from "sonner";
import { ShieldCheck, LogOut, Loader2, Smartphone } from "lucide-react";

export const Route = createFileRoute("/overeni-kodu")({
  head: () => ({
    meta: [
      { title: "Ověření kódu | Autoport APP" },
      { name: "description", content: "Zadejte šestimístný kód z autentizační aplikace." },
      { property: "og:title", content: "Ověření kódu | Autoport APP" },
      { property: "og:description", content: "Zadejte šestimístný kód z autentizační aplikace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) throw redirect({ to: "/auth" });
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (hasSecondFactor(aal)) throw redirect({ to: "/dashboard" });
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const verified = (factors?.totp ?? []).filter((f) => f.status === "verified");
    if (verified.length === 0) throw redirect({ to: "/auth" });
  },
  component: VerifyCodePage,
});

function VerifyCodePage() {
  const navigate = useNavigate();
  const fetchAccess = useServerFn(getMyAccess);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [lostPhone, setLostPhone] = useState(false);

  async function goToApp() {
    try {
      const acc = await fetchAccess({});
      navigate({ to: acc.isAdmin ? "/dashboard" : "/admin", replace: true });
    } catch {
      navigate({ to: "/admin", replace: true });
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const clean = code.replace(/\D/g, "");
    if (clean.length !== 6) {
      return toast.error("Zadejte šestimístný kód.");
    }
    setBusy(true);
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const factor = (factors?.totp ?? []).find((f) => f.status === "verified");
    if (!factor) {
      setBusy(false);
      return toast.error("Dvoufázové ověření není nastavené.");
    }
    const ch = await supabase.auth.mfa.challenge({ factorId: factor.id });
    if (ch.error || !ch.data) {
      setBusy(false);
      return toast.error("Kód se nepodařilo zkontrolovat. Zkuste to znovu.");
    }
    const vf = await supabase.auth.mfa.verify({
      factorId: factor.id,
      challengeId: ch.data.id,
      code: clean,
    });
    setBusy(false);
    if (vf.error) {
      setCode("");
      return toast.error("Kód neplatí. Zkontrolujte, že máte v telefonu správný čas.");
    }
    await goToApp();
  }

  async function logout() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4 py-10"
      style={{
        background:
          "radial-gradient(1200px 600px at 50% -10%, rgba(249,115,22,0.08), transparent 60%), linear-gradient(135deg, #f8fafc 0%, #f1f5f9 60%, #e2e8f0 100%)",
      }}
    >
      <div className="w-full max-w-[440px]">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="rounded-2xl bg-card px-6 py-3 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.15)]">
            <img src={autoportLogo.url} alt="Autoport APP" className="h-10 w-auto object-contain" />
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            Dvoufázové ověření
          </p>
        </div>

        <Card className="overflow-hidden border-border bg-card shadow-card">
          <div className="px-7 pb-7 pt-7">
            <div className="mb-5 flex items-start gap-3">
              <div className="mt-0.5 rounded-xl bg-primary/10 p-2.5 text-primary">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Zadejte kód</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Otevřete autentizační aplikaci v telefonu a přepište šestimístný kód. Každý kód
                  platí jen půl minuty.
                </p>
              </div>
            </div>

            {lostPhone ? (
              <div className="space-y-4">
                <p className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning-foreground">
                  Když telefon nemáte po ruce, vypne vám dvoufázové ověření administrátor. Napište
                  nebo zavolejte někomu, kdo má přístup do správy uživatelů.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full rounded-xl"
                  onClick={() => setLostPhone(false)}
                >
                  Mám kód, chci zadat
                </Button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <Label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Kód z aplikace
                  </Label>
                  <Input
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    maxLength={6}
                    className="h-12 rounded-xl border-input bg-muted/40 text-center font-mono text-xl tracking-[0.4em] text-foreground placeholder:text-muted-foreground focus-visible:border-primary/60 focus-visible:ring-primary/30"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="h-12 w-full rounded-xl text-base font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-95 active:scale-[0.99]"
                  disabled={busy || code.length !== 6}
                >
                  {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
                  Ověřit a pokračovat
                </Button>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setLostPhone(true)}
                    className="text-xs text-muted-foreground transition-colors hover:text-primary"
                  >
                    Nemám kód po ruce
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-destructive"
                  >
                    <LogOut className="h-3 w-3" />
                    Odhlásit se
                  </button>
                </div>
              </form>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
