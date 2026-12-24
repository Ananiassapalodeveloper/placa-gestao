import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function FilterLinks({ base, param, current, options }: { base: string; param: string; current: string; options: { key: string; label: string; n: number }[] }) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {options.map((t) => (
        <Button key={t.key} asChild size="sm" variant={current === t.key ? "default" : "outline"}>
          <Link href={t.key === "all" ? base : `${base}?${param}=${t.key}`}>{t.label} <Badge variant={current === t.key ? "secondary" : "outline"} className="ml-1">{t.n}</Badge></Link>
        </Button>
      ))}
    </div>
  );
}
