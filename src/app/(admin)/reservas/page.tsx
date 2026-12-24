import { getDb } from "@/lib/db";
import { RESERVATION_STATUS, type ReservationStatus } from "@/lib/types";
import { fmtDate } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { FilterLinks } from "@/components/filter-links";
import { ReservationBadge } from "@/components/status";
import { ReservationStatusSelect } from "@/components/reservation-controls";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function Reservations({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams;
  const db = await getDb();
  const filter = estado && estado in RESERVATION_STATUS ? (estado as ReservationStatus) : "all";
  const rows = db.reservations.filter((r) => filter === "all" || r.status === filter).slice(0, 150);
  const keys = Object.keys(RESERVATION_STATUS) as ReservationStatus[];
  return (
    <>
      <PageHeader title="Reservas" description={`Quando o alojamento não passa a reserva de "Solicitada" para "Hospedado" em ${db.settings.reservationMinutes} min, ela expira e o quarto fica livre.`} />
      <FilterLinks base="/reservas" param="estado" current={filter} options={[{ key: "all", label: "Todas", n: db.reservations.length }, ...keys.map((k) => ({ key: k, label: RESERVATION_STATUS[k], n: db.reservations.filter((r) => r.status === k).length }))]} />
      <Card className="py-0">
        <Table>
          <TableHeader><TableRow><TableHead>Cliente</TableHead><TableHead>Alojamento</TableHead><TableHead>Quarto</TableHead><TableHead>Criada</TableHead><TableHead>Limite</TableHead><TableHead>Estado</TableHead><TableHead>Intervir</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map((r) => {
              const p = db.properties.find((x) => x.id === r.propertyId);
              return (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{db.clients.find((c) => c.id === r.clientId)?.name}</TableCell>
                  <TableCell>{p?.name}</TableCell>
                  <TableCell>{p?.rooms.find((x) => x.id === r.roomId)?.name}</TableCell>
                  <TableCell className="text-muted-foreground">{fmtDate(r.createdAt)}</TableCell>
                  <TableCell className="text-muted-foreground">{r.status === "requested" ? fmtDate(r.expiresAt) : "—"}</TableCell>
                  <TableCell><ReservationBadge status={r.status} /></TableCell>
                  <TableCell><ReservationStatusSelect id={r.id} status={r.status} /></TableCell>
                </TableRow>
              );
            })}
            {!rows.length && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">Sem reservas.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
