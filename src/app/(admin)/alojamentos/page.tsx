import Link from "next/link";
import { getDb } from "@/lib/db";
import { CATEGORIES, PROPERTY_STATUS, type PropertyStatus } from "@/lib/types";
import { fmtDate } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { PropertyBadge } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export default async function Properties({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams;
  const db = await getDb();
  const filter = (estado && estado in PROPERTY_STATUS ? estado : "all") as PropertyStatus | "all";
  const rows = db.properties.filter((p) => filter === "all" || p.status === filter).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const count = (s: PropertyStatus) => db.properties.filter((p) => p.status === s).length;
  const tabs: { key: string; label: string; n: number }[] = [
    { key: "all", label: "Todos", n: db.properties.length },
    ...(Object.keys(PROPERTY_STATUS) as PropertyStatus[]).map((k) => ({ key: k, label: PROPERTY_STATUS[k], n: count(k) })),
  ];
  return (
    <>
      <PageHeader title="Alojamentos" description="Os alojamentos ficam em revisão até as imagens cumprirem a política (sem nome, morada ou contactos)." />
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Button key={t.key} asChild size="sm" variant={filter === t.key ? "default" : "outline"}>
            <Link href={t.key === "all" ? "/alojamentos" : `/alojamentos?estado=${t.key}`}>
              {t.label} <Badge variant={filter === t.key ? "secondary" : "outline"} className={cn("ml-1")}>{t.n}</Badge>
            </Link>
          </Button>
        ))}
      </div>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Alojamento</TableHead><TableHead>Categoria</TableHead><TableHead>Zona</TableHead><TableHead>Proprietário</TableHead><TableHead>Quartos livres</TableHead><TableHead>Submetido</TableHead><TableHead>Estado</TableHead><TableHead /></TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.name}</TableCell>
                <TableCell>{CATEGORIES[p.category]}</TableCell>
                <TableCell>{p.zone}</TableCell>
                <TableCell>{db.owners.find((o) => o.id === p.ownerId)?.name ?? "—"}</TableCell>
                <TableCell className="tabular-nums">{p.rooms.reduce((a, r) => a + r.available, 0)} / {p.rooms.reduce((a, r) => a + r.total, 0)}</TableCell>
                <TableCell className="text-muted-foreground">{fmtDate(p.submittedAt)}</TableCell>
                <TableCell><PropertyBadge status={p.status} /></TableCell>
                <TableCell className="text-right"><Button asChild size="sm" variant={p.status === "pending_review" ? "default" : "outline"}><Link href={`/alojamentos/${p.id}`}>{p.status === "pending_review" ? "Rever" : "Abrir"}</Link></Button></TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableRow><TableCell colSpan={8} className="py-10 text-center text-muted-foreground">Nenhum alojamento neste estado.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
