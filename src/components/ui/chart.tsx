"use client";
import * as React from "react";
import * as RechartsPrimitive from "recharts";
import { cn } from "@/lib/utils";

export type ChartConfig = Record<string, { label?: React.ReactNode; color?: string }>;

const ChartContext = React.createContext<{ config: ChartConfig } | null>(null);
function useChart() {
  const ctx = React.useContext(ChartContext);
  if (!ctx) throw new Error("useChart deve estar dentro de <ChartContainer />");
  return ctx;
}

function ChartContainer({ id, className, children, config, ...props }: React.ComponentProps<"div"> & { config: ChartConfig; children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"] }) {
  const uid = React.useId();
  const chartId = `chart-${id || uid.replace(/:/g, "")}`;
  const css = Object.entries(config)
    .filter(([, c]) => c.color)
    .map(([k, c]) => `  --color-${k}: ${c.color};`)
    .join("\n");
  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-slot="chart"
        data-chart={chartId}
        className={cn(
          "flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden",
          className,
        )}
        {...props}
      >
        <style dangerouslySetInnerHTML={{ __html: `[data-chart=${chartId}] {\n${css}\n}` }} />
        <RechartsPrimitive.ResponsiveContainer>{children}</RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

const ChartTooltip = RechartsPrimitive.Tooltip;
const ChartLegend = RechartsPrimitive.Legend;

type Item = { dataKey?: string | number; name?: string | number; value?: number | string; color?: string; payload?: Record<string, unknown> & { fill?: string } };

function ChartTooltipContent({
  active,
  payload,
  label,
  className,
  formatter,
  hideLabel = false,
}: {
  active?: boolean;
  payload?: Item[];
  label?: React.ReactNode;
  className?: string;
  formatter?: (value: number | string, name: string) => React.ReactNode;
  hideLabel?: boolean;
}) {
  const { config } = useChart();
  if (!active || !payload?.length) return null;
  return (
    <div className={cn("grid min-w-[8rem] items-start gap-1.5 rounded-lg border bg-background px-2.5 py-1.5 text-xs shadow-xl", className)}>
      {!hideLabel && label != null && <div className="font-medium">{label}</div>}
      <div className="grid gap-1.5">
        {payload.map((item, i) => {
          const key = String(item.dataKey ?? item.name ?? i);
          const nameKey = String(item.name ?? key);
          const cfg = config[key] ?? config[nameKey];
          const color = item.payload?.fill ?? item.color;
          const name = String(cfg?.label ?? item.name ?? key);
          return (
            <div key={i} className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: color }} />
              <span className="text-muted-foreground">{name}</span>
              <span className="ml-auto pl-3 font-mono font-medium text-foreground tabular-nums">
                {formatter && item.value !== undefined ? formatter(item.value, name) : Number(item.value).toLocaleString("pt-PT")}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ChartLegendContent({ payload, className }: { payload?: { value?: string; color?: string; dataKey?: string }[]; className?: string }) {
  const { config } = useChart();
  if (!payload?.length) return null;
  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-4 pt-3", className)}>
      {payload.map((item, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="size-2 rounded-[2px]" style={{ background: item.color }} />
          {config[String(item.dataKey ?? item.value)]?.label ?? item.value}
        </div>
      ))}
    </div>
  );
}

export { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent };
