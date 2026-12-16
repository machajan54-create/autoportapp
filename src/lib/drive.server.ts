const GATEWAY_BASE = "https://connector-gateway.lovable.dev/google_drive";

/** Volání Google Disku přes propojený účet. Vrací syrovou odpověď. */
export async function driveRequest(path: string, init: RequestInit = {}): Promise<Response> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connKey = process.env["GOOGLE_DRIVE_API_KEY"];
  if (!lovableKey || !connKey) throw new Error("Google Disk není s aplikací propojený.");
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${lovableKey}`);
  headers.set("X-Connection-Api-Key", connKey);
  if (typeof init.body === "string" && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return fetch(`${GATEWAY_BASE}${path}`, { ...init, headers });
}

export async function driveJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await driveRequest(path, init);
  const text = await res.text();
  if (!res.ok) {
    console.error(`[drive] ${init.method ?? "GET"} ${path.split("?")[0]} failed [${res.status}]: ${text.slice(0, 500)}`);
    throw new Error(`Google Disk požadavek odmítl (chyba ${res.status}). Zkuste to prosím znovu.`);
  }
  return (text ? JSON.parse(text) : {}) as T;
}
