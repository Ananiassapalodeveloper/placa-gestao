import Link from "next/link";
import { AlertTriangle, Banknote, Building2, CalendarCheck, Search, Timer } from "lucide-react";
import { dashboardStats } from "@/lib/domain";
import { getDb } from "@/lib/db";
import { fmtDate, fmtKz } from "@/lib/utils";
import { RESERVATION_STATUS, type ReservationStatus } from "@/lib/types";
import { PageHeader, Stat } from "@/components/page-header";
import { DashboardCharts } from "@/components/dashboard-charts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function Dashboard() {
  const s = await dashboardStats(30);
  const db = await getDb();
  const order: ReservationStatus[] = ["requested", "checked_in", "completed", "cancelled", "rejected", "expired"];
  const byRes = order.map((k) => ({ status: k, label: RESERVATION_STATUS[k], total: s.byReservationStatus[k] ?? 0 }));
  return (
    <>
      <PageHeader title="Visão geral" description="Últimos 30 dias, a menos que indicado" />
      {s.propertiesPending > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4">
          <AlertTriangle className="size-5 text-warning" />
          <div className="text-sm">
            <b>{s.propertiesPending}</b> alojamento(s) à espera de revisão de imagens antes de ficarem públicos.
          </div>
          <Button asChild size="sm" className="ml-auto"><Link href="/alojamentos?estado=pending_review">Rever agora</Link></Button>
        </div>
      )}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Receita (30 dias)" value={fmtKz(s.revenue)} hint={`${s.paymentsConfirmed} pagamentos confirmados · ${s.paymentsPending} pendentes`} icon={<Banknote className="size-4" />} />
        <Stat label="Pesquisas (30 dias)" value={s.searches} hint={`${s.conversion}% pagam para desbloquear`} icon={<Search className="size-4" />} />
        <Stat label="Reservas (30 dias)" value={s.reservations} hint={`${s.activeReservations} activas · ${s.expiredRate}% expiraram`} icon={<CalendarCheck className="size-4" />} />
        <Stat label="Alojamentos públicos" value={s.propertiesPublic} hint={`${s.owners} proprietários · ${s.clients} clientes`} icon={<Building2 className="size-4" />} />
      </div>
      <DashboardCharts series={s.series} byCategory={s.byCategory} byZone={s.byZone} byReservationStatus={byRes} />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Timer className="size-4" /> Reservas a decorrer</CardTitle>
            <CardDescription>Aguardam confirmação do alojamento (limite de {db.settings.reservationMinutes} min)</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            {db.reservations.filter((r) => r.status === "requested").slice(0, 6).map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-md border px-3 py-2">
                <span>{db.properties.find((p) => p.id === r.propertyId)?.name} <span className="text-muted-foreground">· {db.clients.find((c) => c.id === r.clientId)?.name}</span></span>
                <span className="text-muted-foreground">expira {fmtDate(r.expiresAt)}</span>
              </div>
            ))}
            {!db.reservations.some((r) => r.status === "requested") && <p className="text-muted-foreground">Sem reservas pendentes.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Actividade da equipa</CardTitle>
            <CardDescription>Últimas acções no painel</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            {db.audit.slice(0, 6).map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-3 border-b pb-2 last:border-0">
                <span><b>{a.actor}</b> · {a.action} <span className="text-muted-foreground">({a.target})</span></span>
                <span className="shrink-0 text-xs text-muted-foreground">{fmtDate(a.at)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
