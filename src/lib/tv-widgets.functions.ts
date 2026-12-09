import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Public, token-scoped read of aggregated data for the TV Display.
// Never returns PII. Validates the display token before returning data.

const InputSchema = z.object({
  token: z.string().min(4).max(200),
  widget: z.enum(["stats", "at_work", "vehicles", "news", "weather", "sauto"]),
});

export type TvVehicleCard = {
  id: string;
  znacka: string;
  model: string;
  rok_vyroby: number | null;
  pocet_km: number | null;
  barva: string | null;
  photo_url: string | null;
};

export type TvWidgetResult =
  | {
      widget: "stats";
      day: { vykupy: number; prodano: number; ukoly_done: number };
      week: { vykupy: number; prodano: number };
    }
  | { widget: "at_work"; people: { name: string }[] }
  | { widget: "vehicles"; vehicles: TvVehicleCard[] }
  | { widget: "news"; items: { id: string; title: string; body: string | null }[] }
  | { widget: "weather"; temp_c: number | null; code: number | null; city: string }
  | { widget: "sauto"; ads: TvSautoAd[] };

export type TvSautoAd = {
  id: number;
  name: string;
  price: number | null;
  price_by_agreement: boolean;
  year: number | null;
  km: number | null;
  fuel: string | null;
  gearbox: string | null;
  photo_url: string | null;
};

// Veřejný profil prodejce na Sauto.cz (Autoport s.r.o.)
const SAUTO_PREMISE_ID = 161030;

export const getTvWidgetData = createServerFn({ method: "POST" })
  .validator((d: unknown) => InputSchema.parse(d))
  .handler(async ({ data }): Promise<TvWidgetResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Validate token
    const { data: cfg, error: cfgErr } = await supabaseAdmin
      .from("display_config")
      .select("id, token")
      .eq("token", data.token)
      .maybeSingle();
    if (cfgErr) throw new Error(cfgErr.message);
    if (!cfg) throw new Error("Neplatný token");

    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const startOfWeek = new Date(startOfDay);
    startOfWeek.setDate(startOfDay.getDate() - ((startOfDay.getDay() + 6) % 7));

    if (data.widget === "stats") {
      const [vDay, vWeek, prodDay, prodWeek, ukoly] = await Promise.all([
        supabaseAdmin
          .from("vykupy")
          .select("id", { count: "exact", head: true })
          .gte("created_at", startOfDay.toISOString()),
        supabaseAdmin
          .from("vykupy")
          .select("id", { count: "exact", head: true })
          .gte("created_at", startOfWeek.toISOString()),
        supabaseAdmin
          .from("vykupy")
          .select("id", { count: "exact", head: true })
          .eq("stav", "Prodáno")
          .gte("stav_changed_at", startOfDay.toISOString()),
        supabaseAdmin
          .from("vykupy")
          .select("id", { count: "exact", head: true })
          .eq("stav", "Prodáno")
          .gte("stav_changed_at", startOfWeek.toISOString()),
        supabaseAdmin
          .from("tasks")
          .select("id", { count: "exact", head: true })
          .eq("status", "done")
          .gte("updated_at", startOfDay.toISOString()),
      ]);
      return {
        widget: "stats",
        day: { vykupy: vDay.count ?? 0, prodano: prodDay.count ?? 0, ukoly_done: ukoly.count ?? 0 },
        week: { vykupy: vWeek.count ?? 0, prodano: prodWeek.count ?? 0 },
      };
    }

    if (data.widget === "at_work") {
      const { data: rows } = await supabaseAdmin
        .from("attendance_records")
        .select("employee_id, check_in, check_out")
        .gte("check_in", startOfDay.toISOString())
        .is("check_out", null);
      const ids = Array.from(new Set((rows ?? []).map((r: any) => r.employee_id).filter(Boolean)));
      if (!ids.length) return { widget: "at_work", people: [] };
      const { data: emps } = await supabaseAdmin
        .from("attendance_employees")
        .select("id, name")
        .in("id", ids);
      const fmt = (fullName: string) => {
        const parts = fullName.trim().split(/\s+/);
        if (parts.length < 2) return parts[0] ?? "";
        const last = parts[parts.length - 1];
        return `${parts[0]} ${last[0]}.`;
      };
      return {
        widget: "at_work",
        people: (emps ?? []).map((e: any) => ({ name: fmt(e.name) })),
      };
    }

    if (data.widget === "vehicles") {
      const { data: rows } = await supabaseAdmin
        .from("vykupy")
        .select("id, znacka, model, rok_vyroby, pocet_km, barva, stav, stav_changed_at")
        .eq("stav", "Vykoupeno")
        .order("stav_changed_at", { ascending: false })
        .limit(8);
      const list = rows ?? [];
      // Photos (first photo per vykup)
      const photos: Record<string, string | null> = {};
      if (list.length) {
        const { data: ph } = await supabaseAdmin
          .from("vykup_photos")
          .select("vykup_id, storage_path, created_at")
          .in(
            "vykup_id",
            list.map((r: any) => r.id),
          )
          .order("created_at", { ascending: true });
        for (const p of ph ?? []) {
          if (!photos[(p as any).vykup_id]) photos[(p as any).vykup_id] = (p as any).storage_path;
        }
        const paths = Object.values(photos).filter((v): v is string => !!v);
        if (paths.length) {
          const { data: signed } = await supabaseAdmin.storage
            .from("vykup-photos")
            .createSignedUrls(paths, 60 * 60 * 6);
          const map = new Map((signed ?? []).map((s: any) => [s.path, s.signedUrl]));
          for (const k of Object.keys(photos)) {
            const path = photos[k];
            photos[k] = path ? (map.get(path) ?? null) : null;
          }
        }
      }
      return {
        widget: "vehicles",
        vehicles: list.map((r: any) => ({
          id: r.id,
          znacka: r.znacka,
          model: r.model,
          rok_vyroby: r.rok_vyroby,
          pocet_km: r.pocet_km,
          barva: r.barva,
          photo_url: photos[r.id] ?? null,
        })),
      };
    }

    if (data.widget === "news") {
      const { data: rows } = await supabaseAdmin
        .from("display_news")
        .select("id, title, body, active, valid_from, valid_to, sort_order, created_at")
        .eq("active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(10);
      const nowMs = Date.now();
      const items = (rows ?? []).filter((r: any) => {
        if (r.valid_from && Date.parse(r.valid_from) > nowMs) return false;
        if (r.valid_to && Date.parse(r.valid_to) < nowMs) return false;
        return true;
      });
      return {
        widget: "news",
        items: items.map((r: any) => ({ id: r.id, title: r.title, body: r.body })),
      };
    }

    if (data.widget === "weather") {
      // Open-meteo, no API key. Default Brno (Autoport).
      const city = "Brno";
      const lat = 49.1951;
      const lon = 16.6068;
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=Europe%2FPrague`,
        );
        const json: any = await res.json();
        return {
          widget: "weather",
          temp_c: json?.current?.temperature_2m ?? null,
          code: json?.current?.weather_code ?? null,
          city,
        };
      } catch {
        return { widget: "weather", temp_c: null, code: null, city };
      }
    }

    if (data.widget === "sauto") {
      try {
        const res = await fetch(
          `https://www.sauto.cz/api/v1/items/search?premise_id=${SAUTO_PREMISE_ID}&per_page=60`,
          { headers: { "User-Agent": "Mozilla/5.0 (AutoportTV)" } },
        );
        const json: any = await res.json();
        const results: any[] = Array.isArray(json?.results) ? json.results : [];
        const ads: TvSautoAd[] = results.slice(0, 36).map((r) => {
          const rawImg = r?.images?.[0]?.url as string | undefined;
          // Sauto CDN vyžaduje transformační parametry, jinak vrací 401
          const img = rawImg
            ? `${rawImg}?fl=exf|res,1024,768,1|wrm,/watermark/sauto.png,10,10|jpg,80,,1`
            : undefined;
          const yearSrc = r?.manufacturing_date ?? r?.in_operation_date;
          return {
            id: r.id,
            name: r.name ?? "",
            price: typeof r.price === "number" ? r.price : null,
            price_by_agreement: !!r.price_by_agreement,
            year: yearSrc ? Number(String(yearSrc).slice(0, 4)) : null,
            km: typeof r.tachometer === "number" ? r.tachometer : null,
            fuel: r?.fuel_cb?.name ?? null,
            gearbox: r?.gearbox_cb?.name ?? null,
            photo_url: img ? (img.startsWith("//") ? `https:${img}` : img) : null,
          };
        });
        return { widget: "sauto", ads };
      } catch {
        return { widget: "sauto", ads: [] };
      }
    }

    throw new Error("Unknown widget");
  });

// Admin-only read of the first display token; the showroom TV itself uses its /tv/$token link.
export const getTvPublicToken = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
  const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (isAdmin !== true) return { token: null as string | null };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("display_config")
    .select("token")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return { token: (data?.token as string | undefined) ?? null };
});

// Public, token-scoped read of TV config + active slides (TV runs without login).
export const getTvDisplayData = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ token: z.string().min(4).max(200) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: cfg, error } = await supabaseAdmin
      .from("display_config")
      .select("*")
      .eq("token", data.token)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!cfg) throw new Error("Neplatný token TV displeje");
    const { data: rows, error: sErr } = await supabaseAdmin
      .from("slides")
      .select("*")
      .eq("active", true)
      .order("sort_order", { ascending: true });
    if (sErr) throw new Error(sErr.message);
    // Pre-sign storage paths server-side (slides bucket is not readable anonymously).
    const sign = async (raw: unknown): Promise<unknown> => {
      if (typeof raw !== "string" || !raw || /^https?:\/\//i.test(raw) || raw.startsWith("data:")) return raw;
      const { data: s } = await supabaseAdmin.storage.from("slides").createSignedUrl(raw, 60 * 60 * 6);
      return s?.signedUrl ?? null;
    };
    const signed = await Promise.all(
      (rows ?? []).map(async (r: any) => {
        const payload = r.payload && typeof r.payload === "object" ? { ...r.payload } : r.payload;
        if (payload && typeof payload.storage_path === "string") payload.storage_path = await sign(payload.storage_path);
        return { ...r, image_url: await sign(r.image_url), payload };
      }),
    );
    return { cfg: cfg as any, rows: signed as any[] };
  });
