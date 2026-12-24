import { getDb } from "@/lib/db";
import { CATEGORIES, PAYMENT_STATUS, RESERVATION_STATUS } from "@/lib/types";
import { fmtDate, fmtKz } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { ClientHistoryButton, type ClientHistory } from "@/components/client-history";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function Users() {
  const db = await getDb();
  const rows = db.clients.map((c) => {
    const reservations = db.reservations.filter((r) => r.clientId === c.id);
    const payments = db.payments.filter((p) => p.clientId === c.id);
    const history: ClientHistory = {
      id: c.id, name: c.name, email: c.email, phone: c.phone, status: c.status, createdAt: c.createdAt,
      reservations: reservations.map((r) => ({ id: r.id, property: db.properties.find((p) => p.id === r.propertyId)?.name ?? "—", status: RESERVATION_STATUS[r.status], at: r.createdAt })),
      payments: payments.map((p) => ({ id: p.id, category: CATEGORIES[p.category], amount: p.amount, status: PAYMENT_STATUS[p.status], at: p.createdAt })),
      searches: db.searches.filter((s) => s.clientId === c.id).slice(0, 30).map((s) => ({ id: s.id, category: CATEGORIES[s.category], zone: s.zone, at: s.createdAt })),
    };
    return { c, history, spent: payments.filter((p) => p.status === "confirmed").reduce((a, p) => a + p.amount, 0), nRes: reservations.length };
  });
  return (
    <>
      <PageHeader title="Utilizadores" description="Clientes que criaram conta na app. Pode consultar o histórico e bloquear contas." />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Nome</TableHead><TableHead>Email</TableHead><TableHead>Telefone</TableHead><TableHead>Registo</TableHead><TableHead>Reservas</TableHead><TableHead>Gasto</TableHead><TableHead>Estado</TableHead><TableHead /></TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ c, history, spent, nRes }) => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.name}</TableCell>
                <TableCell>{c.email}</TableCell>
                <TableCell>{c.phone}</TableCell>
                <TableCell className="text-muted-foreground">{fmtDate(c.createdAt, false)}</TableCell>
                <TableCell className="tabular-nums">{nRes}</TableCell>
                <TableCell className="tabular-nums">{fmtKz(spent)}</TableCell>
                <TableCell>{c.status === "active" ? <Badge variant="success">Activo</Badge> : <Badge variant="destructive">Bloqueado</Badge>}</TableCell>
                <TableCell><ClientHistoryButton c={history} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
