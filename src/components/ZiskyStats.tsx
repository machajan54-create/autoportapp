import { Bar, BarChart, CartesianGrid, Line, ComposedChart, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { czk, groupStats, monthlyStats, type ProfitExtra, type ProfitSale } from "@/lib/zisky";

const kusyConfig = { kusy: { label: "Předáno", color: "var(--primary)" }, cil: { label: "Cíl", color: "var(--warning)" } } satisfies ChartConfig;
const ziskConfig = { zisk: { label: "Zisk vozů vč. bonusu", color: "var(--primary)" }, extras: { label: "Bonusy a příspěvky", color: "var(--success)" } } satisfies ChartConfig;

export function ZiskyStats({ sales, periodSales, targets, extras }: { sales: ProfitSale[]; periodSales: ProfitSale[]; targets: Record<number, number>; extras: ProfitExtra[] }) {
  const months = monthlyStats(sales, targets, extras);
  const models = groupStats(periodSales, "model").slice(0, 8);
  const kanaly = groupStats(periodSales, "kanal");
  const ddg = periodSales.filter((s) => s.ddg).length;
  const fin = periodSales.filter((s) => (s.provize ?? 0) > 0).length;
  const share = (v: number) => (periodSales.length ? `${Math.round((v / periodSales.length) * 100)} %` : "—");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Mini label="Podíl DDG" value={share(ddg)} sub={`${ddg} vozů`} />
        <Mini label="S financováním" value={share(fin)} sub={`${fin} vozů`} />
        <Mini label="Prodaných vozů" value={String(periodSales.length)} sub="ve vybraném období" />
        <Mini label="Nejprodávanější model" value={models[0]?.name ?? "—"} sub={models[0] ? `${models[0].kusy} vozů` : ""} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Předané vozy a cíl po měsících</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={kusyConfig} className="h-64 w-full">
              <ComposedChart data={months}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis width={30} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="kusy" fill="var(--color-kusy)" radius={4} />
                <Line dataKey="cil" stroke="var(--color-cil)" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ChartContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Zisk po měsících</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={ziskConfig} className="h-64 w-full">
              <BarChart data={months}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis width={50} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
                <ChartTooltip content={<ChartTooltipContent formatter={(v, name) => `${ziskConfig[name as keyof typeof ziskConfig]?.label ?? name}: ${czk(Number(v))}`} />} />
                <Bar dataKey="zisk" stackId="a" fill="var(--color-zisk)" />
                <Bar dataKey="extras" stackId="a" fill="var(--color-extras)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <GroupTable title="Modely" rows={models} />
        <GroupTable title="Prodejní kanály" rows={kanaly} />
      </div>
    </div>
  );
}

function Mini({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card>
      <CardHeader className="pb-1"><CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle></CardHeader>
      <CardContent><div className="truncate text-xl font-bold tabular-nums">{value}</div><div className="text-xs text-muted-foreground">{sub}</div></CardContent>
    </Card>
  );
}

function GroupTable({ title, rows }: { title: string; rows: ReturnType<typeof groupStats> }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Název</TableHead><TableHead className="text-right">Vozů</TableHead>
            <TableHead className="text-right">Zisk</TableHead><TableHead className="hidden text-right sm:table-cell">Průměr / vůz</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.name}>
                <TableCell className="max-w-[12rem] truncate font-medium">{r.name}</TableCell>
                <TableCell className="text-right tabular-nums">{r.kusy}</TableCell>
                <TableCell className="text-right tabular-nums">{czk(r.zisk)}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{czk(r.prumer)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
