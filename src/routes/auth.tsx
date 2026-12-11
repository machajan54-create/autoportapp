import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import autoportLogo from "@/assets/autoport-logo.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { getMyAccess } from "@/lib/claims.functions";
import { needsSecondFactor } from "@/lib/mfa";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Přihlášení | Autoport APP" },
    { name: "description", content: "Přihlášení zaměstnanců do interního systému Autoport APP." },
    { property: "og:title", content: "Přihlášení | Autoport APP" },
    { property: "og:description", content: "Přihlášení zaměstnanců do interního systému Autoport APP." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const fetchAccess = useServerFn(getMyAccess);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return;
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (needsSecondFactor(aal)) {
        navigate({ to: "/overeni-kodu", replace: true });
        return;
      }
      try {
        const acc = await fetchAccess({});
        navigate({ to: acc.isAdmin ? "/dashboard" : "/admin" });
      } catch {
        navigate({ to: "/admin" });
      }
    });
  }, [navigate, fetchAccess]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setBusy(false);
      return toast.error(
        error.message === "Invalid login credentials"
          ? "Nesprávný e-mail nebo heslo. Zkuste to znovu, nebo si obnovte heslo."
          : "Přihlášení se nezdařilo. Zkuste to prosím znovu.",
      );
    }
    try {
      const acc = await fetchAccess({});
      if (!acc.approved) {
        await supabase.auth.signOut();
        setBusy(false);
        return toast.error("Váš účet čeká na schválení super adminem.");
      }
      setBusy(false);
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (needsSecondFactor(aal)) {
        navigate({ to: "/overeni-kodu", replace: true });
        return;
      }
      navigate({ to: acc.isAdmin ? "/dashboard" : "/admin" });
      return;
    } catch (e) {
      setBusy(false);
      return toast.error((e as Error).message);
    }
  }

  async function sendReset(e: React.FormEvent) {
    e.preventDefault();
    if (!resetEmail) return;
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
      redirectTo: window.location.origin + "/reset-password",
    });
    setBusy(false);
    if (error) return toast.error("E-mail pro obnovu hesla se nepodařilo odeslat. Zkuste to prosím znovu.");
    toast.success("Pokud účet existuje, odeslali jsme e-mail s instrukcemi.");
    setResetMode(false);
    setResetEmail("");
  }

  return (
    <div
      className="relative flex min-h-screen items-center justify-center px-4 py-10"
      style={{
        background:
          "radial-gradient(1200px 600px at 50% -10%, rgba(249,115,22,0.08), transparent 60%), linear-gradient(135deg, #f8fafc 0%, #f1f5f9 60%, #e2e8f0 100%)",
      }}
    >
      <div className="w-full max-w-[440px]">
        {/* Brand header */}
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="rounded-2xl bg-card px-6 py-3 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.15)]">
            <img src={autoportLogo.url} alt="Autoport APP" className="h-10 w-auto object-contain" />
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            Interní systém 2026
          </p>
        </div>

        {/* Auth card */}
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card backdrop-blur">
          <div className="px-7 pb-2 pt-7">
            <div className="mb-2 text-center">
              <h2 className="text-lg font-semibold text-foreground">Přihlášení</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Účty zakládá administrátor. Pokud nemáte přístup, kontaktujte ho.
              </p>
            </div>
            <div>
              {resetMode ? (
                <form onSubmit={sendReset} className="mt-6 space-y-4">
                  <div>
                    <Label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      E-mail pro reset hesla
                    </Label>
                    <Input
                      type="email"
                      className="h-11 rounded-xl border-input bg-muted/40 text-foreground placeholder:text-muted-foreground focus-visible:border-primary/60 focus-visible:ring-primary/30"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    className="h-12 w-full rounded-xl text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90"
                   
                    disabled={busy}
                  >
                    Odeslat odkaz pro reset
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full rounded-xl border-input bg-transparent text-foreground hover:bg-muted hover:text-foreground"
                    onClick={() => setResetMode(false)}
                  >
                    Zpět na přihlášení
                  </Button>
                </form>
              ) : (
                <form onSubmit={signIn} className="mt-6 space-y-4">
                  <div>
                    <Label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      E-mail
                    </Label>
                    <Input
                      type="email"
                      placeholder="jmeno@autoport.cz"
                      className="h-11 rounded-xl border-input bg-muted/40 text-foreground placeholder:text-muted-foreground focus-visible:border-primary/60 focus-visible:ring-primary/30"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Heslo
                    </Label>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      className="h-11 rounded-xl border-input bg-muted/40 text-foreground placeholder:text-muted-foreground focus-visible:border-primary/60 focus-visible:ring-primary/30"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    className="h-12 w-full rounded-xl text-base font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-transform hover:opacity-95 active:scale-[0.99]"
                   
                    disabled={busy}
                  >
                    Přihlásit se
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setResetMode(true);
                    }}
                    className="block w-full text-center text-xs text-muted-foreground transition-colors hover:text-primary"
                  >
                    Zapomenuté heslo?
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 text-center text-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            ← Zpět na úvod
          </Link>
        </div>
      </div>
    </div>
  );
}
