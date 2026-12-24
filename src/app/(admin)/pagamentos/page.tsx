import { getDb } from "@/lib/db";
import { CATEGORIES, PAYMENT_METHOD, PAYMENT_STATUS, type PaymentStatus } from "@/lib/types";
import { fmtDate, fmtKz } from "@/lib/utils";
import { PageHeader, Stat } from "@/components/page-header";
import { FilterLinks } from "@/components/filter-links";
import { PaymentBadge } from "@/components/status";
import { ConfirmPaymentButton } from "@/components/reservation-controls";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function Payments({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams;
  const db = await getDb();
  const filter = estado && estado in PAYMENT_STATUS ? (estado as PaymentStatus) : "all";
  const rows = db.payments.filter((p) => filter === "all" || p.status === filter).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 150);
  const confirmed = db.payments.filter((p) => p.status === "confirmed");
  const pending = db.payments.filter((p) => p.status === "pending");
  const keys = Object.keys(PAYMENT_STATUS) as PaymentStatus[];
  return (
    <>
      <PageHeader title="Pagamentos" description="O desbloqueio é confirmado pelo servidor. Na demonstração, simule a resposta do gateway com o botão “Confirmar”." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Receita confirmada" value={fmtKz(confirmed.reduce((a, p) => a + p.amount, 0))} hint={`${confirmed.length} pagamentos`} />
        <Stat label="Por confirmar" value={fmtKz(pending.reduce((a, p) => a + p.amount, 0))} hint={`${pending.length} referências geradas`} />
        <Stat label="Multicaixa Express" value={`${confirmed.length ? Math.round((confirmed.filter((p) => p.method === "multicaixa_express").length / confirmed.length) * 100) : 0}%`} hint="dos pagamentos confirmados" />
      </div>
      <FilterLinks base="/pagamentos" param="estado" current={filter} options={[{ key: "all", label: "Todos", n: db.payments.length }, ...keys.map((k) => ({ key: k, label: PAYMENT_STATUS[k], n: db.payments.filter((p) => p.status === k).length }))]} />
      <Card className="py-0">
        <Table>
          <TableHeader><TableRow><TableHead>Referência</TableHead><TableHead>Cliente</TableHead><TableHead>Categoria</TableHead><TableHead>Valor</TableHead><TableHead>Método</TableHead><TableHead>Data</TableHead><TableHead>Estado</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {rows.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-mono text-xs">{p.reference}</TableCell>
                <TableCell className="font-medium">{db.clients.find((c) => c.id === p.clientId)?.name}</TableCell>
                <TableCell>{CATEGORIES[p.category]}</TableCell>
                <TableCell className="tabular-nums">{fmtKz(p.amount)}</TableCell>
                <TableCell>{PAYMENT_METHOD[p.method]}</TableCell>
                <TableCell className="text-muted-foreground">{fmtDate(p.createdAt)}</TableCell>
                <TableCell><PaymentBadge status={p.status} /></TableCell>
                <TableCell className="text-right">{p.status === "pending" && <ConfirmPaymentButton id={p.id} />}</TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableRow><TableCell colSpan={8} className="py-10 text-center text-muted-foreground">Sem pagamentos.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
