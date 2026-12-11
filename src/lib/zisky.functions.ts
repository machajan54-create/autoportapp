import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LEASING_COMPANIES, profitYears, type ProfitExtra, type ProfitSale } from "@/lib/zisky";

const money = z.number().finite().nullable().optional();
const text = (max: number) => z.string().max(max).nullable().optional();

export const saleInput = z.object({
  year: z.number().int().min(2000).max(2100),
  month: z.number().int().min(1).max(12),
  counts: z.boolean().optional(),
  ddg: z.boolean().optional(),
  prihlaseno: z.boolean().nullable().optional(),
  reg_month: z.number().int().min(1).max(12).nullable().optional(),
  model: text(120),
  vis: text(40),
  prodejce: text(120),
  zakaznik: text(255),
  kanal: text(60),
  faktura: money, participace: money, prodej: money, naklady: money,
  dobropisy: money, nenarokove: money, sleva: money, leasing: money,
  gap: money, provize: money, bonus: money, doplnkove: money,
  poznamka: text(2000),
  leasing_spolecnost: z.enum(LEASING_COMPANIES).nullable().optional(),
  gap_ano: z.boolean().nullable().optional(),
});

export const listProfits = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ year: z.number().int() }).parse(d))
  .handler(async ({ context, data }) => {
    const [sales, targets, extras, salesYears, targetYears, extraYears] = await Promise.all([
      context.supabase.from("profit_sales").select("*").eq("year", data.year)
        .order("month").order("poradi", { nullsFirst: false }).order("created_at"),
      context.supabase.from("profit_targets").select("month,target").eq("year", data.year),
      context.supabase.from("profit_extras").select("id,year,month,kind,amount,poznamka").eq("year", data.year).order("month").order("created_at"),
      context.supabase.from("profit_sales").select("year"),
      context.supabase.from("profit_targets").select("year"),
      context.supabase.from("profit_extras").select("year"),
    ]);
    if (extras.error) throw new Error("Nepodařilo se načíst bonusy a příspěvky.");
    if (sales.error) throw new Error("Nepodařilo se načíst prodeje.");
    if (targets.error) throw new Error("Nepodařilo se načíst cíle.");
    const years = profitYears(
      [...(salesYears.data ?? []), ...(targetYears.data ?? []), ...(extraYears.data ?? [])]
        .map((r) => (r as { year: number }).year),
      new Date().getFullYear(),
    );
    return {
      sales: (sales.data ?? []) as unknown as ProfitSale[],
      extras: (extras.data ?? []).map((e) => ({ ...e, amount: Number(e.amount) })) as ProfitExtra[],
      targets: Object.fromEntries((targets.data ?? []).map((t) => [t.month, t.target])) as Record<number, number>,
      years,
    };
  });

export const saveProfitSale = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: z.string().uuid().optional(), values: saleInput }).parse(d))
  .handler(async ({ context, data }) => {
    const q = data.id
      ? context.supabase.from("profit_sales").update(data.values).eq("id", data.id).select("id")
      : context.supabase.from("profit_sales").insert({ ...data.values, created_by: context.userId }).select("id");
    const { data: rows, error } = await q;
    if (error || !rows?.length) throw new Error("Uložení se nepodařilo. Máte přístup k modulu Zisky?");
    return { id: rows[0]!.id as string };
  });

export const deleteProfitSale = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: rows, error } = await context.supabase.from("profit_sales").delete().eq("id", data.id).select("id");
    if (error || !rows?.length) throw new Error("Smazat záznam může jen administrátor.");
    return { ok: true };
  });

export const setProfitTarget = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ year: z.number().int(), month: z.number().int().min(1).max(12), target: z.number().int().min(0).max(1000) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: rows, error } = await context.supabase
      .from("profit_targets").upsert({ ...data, updated_at: new Date().toISOString() }).select("month");
    if (error || !rows?.length) throw new Error("Cíl může měnit jen administrátor.");
    return { ok: true };
  });

export const saveProfitExtra = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      year: z.number().int().min(2000).max(2100),
      month: z.number().int().min(1).max(12),
      kind: z.enum(["bonus_mesicni", "bonus_mimoradny", "prispevek_asistent"]),
      amount: z.number().finite(),
      poznamka: z.string().max(500).nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: rows, error } = await context.supabase
      .from("profit_extras").insert({ ...data, created_by: context.userId }).select("id");
    if (error || !rows?.length) throw new Error("Uložení se nepodařilo. Máte přístup k modulu Zisky?");
    return { id: rows[0]!.id as string };
  });

export const deleteProfitExtra = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: rows, error } = await context.supabase.from("profit_extras").delete().eq("id", data.id).select("id");
    if (error || !rows?.length) throw new Error("Smazat položku může jen administrátor.");
    return { ok: true };
  });
