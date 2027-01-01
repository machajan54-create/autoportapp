import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AdminShell } from "@/components/AdminShell";
import { getMyAccess } from "@/lib/claims.functions";

/** Stránky Nastavení: obsah se načte až administrátorovi, ostatní uvidí hlášku o přístupu. */
export function AdminOnly({ children }: { children: React.ReactNode }) {
  const fetchAccess = useServerFn(getMyAccess);
  const { data: access, isError } = useQuery({ queryKey: ["my-access"], queryFn: () => fetchAccess({}) });
  if (access?.isAdmin) return <>{children}</>;
  return (
    <AdminShell>
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        {access ? (
          <>
            <h1 className="text-lg font-semibold">Nemáte přístup k této stránce</h1>
            <p className="mt-2 text-sm text-muted-foreground">Nastavení může otevřít jen administrátor.</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {isError ? "Oprávnění se nepodařilo ověřit. Obnovte prosím stránku." : "Načítám…"}
          </p>
        )}
      </div>
    </AdminShell>
  );
}
