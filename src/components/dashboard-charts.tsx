"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { fmtKz } from "@/lib/utils";

interface Props {
  series: { day: string; receita: number; reservas: number; pesquisas: number }[];
  byCategory: { key: string; name: string; receita: number; pesquisas: number }[];
  byZone: { zone: string; pesquisas: number }[];
  byReservationStatus: { status: string; label: string; total: number }[];
}

const revenueCfg = { receita: { label: "Receita", color: "var(--chart-1)" } } satisfies ChartConfig;
const activityCfg = { pesquisas: { label: "Pesquisas", color: "var(--chart-3)" }, reservas: { label: "Reservas", color: "var(--chart-2)" } } satisfies ChartConfig;
const zoneCfg = { pesquisas: { label: "Pesquisas", color: "var(--chart-3)" } } satisfies ChartConfig;
const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export function DashboardCharts({ series, byCategory, byZone, byReservationStatus }: Props) {
  const catData = byCategory.map((c, i) => ({ ...c, fill: COLORS[i % 5] }));
  const catCfg: ChartConfig = Object.fromEntries(byCategory.map((c, i) => [c.name, { label: c.name, color: COLORS[i % 5] }]));
  const resData = byReservationStatus.map((r, i) => ({ ...r, fill: COLORS[i % 5] }));
  const resCfg: ChartConfig = Object.fromEntries(byReservationStatus.map((r, i) => [r.label, { label: r.label, color: COLORS[i % 5] }]));
  return (
    <div className="grid gap-4 lg:grid-cols-6">
      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle>Receita diária</CardTitle>
          <CardDescription>Pagamentos confirmados nos últimos 30 dias</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={revenueCfg} className="aspect-auto h-64 w-full">
            <AreaChart data={series} margin={{ left: 4, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="fillReceita" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-receita)" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="var(--color-receita)" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
              <ChartTooltip content={<ChartTooltipContent formatter={(v) => fmtKz(Number(v))} />} />
              <Area dataKey="receita" type="monotone" stroke="var(--color-receita)" strokeWidth={2} fill="url(#fillReceita)" />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Receita por categoria</CardTitle>
          <CardDescription>Total acumulado</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={catCfg} className="mx-auto aspect-square h-64">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent hideLabel formatter={(v) => fmtKz(Number(v))} />} />
              <Pie data={catData} dataKey="receita" nameKey="name" innerRadius={55} strokeWidth={2}>
                {catData.map((d) => <Cell key={d.key} fill={d.fill} />)}
              </Pie>
              <ChartLegend content={<ChartLegendContent />} />
            </PieChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle>Pesquisas e reservas por dia</CardTitle>
          <CardDescription>Procura vs. conversão em reserva</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={activityCfg} className="aspect-auto h-60 w-full">
            <BarChart data={series} margin={{ left: 4, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis tickLine={false} axisLine={false} width={28} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="pesquisas" fill="var(--color-pesquisas)" radius={[3, 3, 0, 0]} />
              <Bar dataKey="reservas" fill="var(--color-reservas)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle>Zonas mais procuradas</CardTitle>
          <CardDescription>Número de pesquisas</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={zoneCfg} className="aspect-auto h-60 w-full">
            <BarChart data={byZone} layout="vertical" margin={{ left: 8, right: 16 }}>
              <CartesianGrid horizontal={false} strokeDasharray="3 3" />
              <YAxis dataKey="zone" type="category" tickLine={false} axisLine={false} width={72} />
              <XAxis type="number" hide />
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Bar dataKey="pesquisas" fill="var(--color-pesquisas)" radius={4} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card className="lg:col-span-6">
        <CardHeader>
          <CardTitle>Reservas por estado</CardTitle>
          <CardDescription>Quantas terminam em hospedagem e quantas expiram sem resposta do alojamento</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={resCfg} className="aspect-auto h-48 w-full">
            <BarChart data={resData} margin={{ left: 4, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={28} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Bar dataKey="total" radius={[4, 4, 0, 0]}>
                {resData.map((d) => <Cell key={d.status} fill={d.fill} />)}
              </Bar>
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}
