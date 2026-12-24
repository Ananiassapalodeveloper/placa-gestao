import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock, Phone, MapPin } from "lucide-react";
import { getDb } from "@/lib/db";
import { CATEGORIES } from "@/lib/types";
import { fmtDate, fmtKz } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { PropertyBadge, ReservationBadge } from "@/components/status";
import { ImageGallery } from "@/components/image-gallery";
import { ReviewPanel } from "@/components/review-panel";
import { RoomStepper } from "@/components/room-stepper";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function PropertyDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();
  const p = db.properties.find((x) => x.id === id);
  if (!p) notFound();
  const owner = db.owners.find((o) => o.id === p.ownerId);
  const reservations = db.reservations.filter((r) => r.propertyId === p.id).slice(0, 10);
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2"><Link href="/alojamentos"><ArrowLeft /> Alojamentos</Link></Button>
      <PageHeader title={p.name} description={`${CATEGORIES[p.category]} · ${p.zone} · submetido ${fmtDate(p.submittedAt)}`}>
        <PropertyBadge status={p.status} />
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="grid content-start gap-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Imagens enviadas</CardTitle>
              <CardDescription>Clique para ampliar e verificar com atenção.</CardDescription>
            </CardHeader>
            <CardContent><ImageGallery images={p.images} /></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Quartos</CardTitle><CardDescription>Disponibilidade actual (a regra dos 60 min liberta quartos automaticamente)</CardDescription></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Tipo</TableHead><TableHead>Preço / noite</TableHead><TableHead>Livres</TableHead></TableRow></TableHeader>
                <TableBody>
                  {p.rooms.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{r.name}</TableCell><TableCell>{fmtKz(r.price)}</TableCell>
                      <TableCell><RoomStepper propertyId={p.id} roomId={r.id} available={r.available} total={r.total} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Reservas recentes</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Cliente</TableHead><TableHead>Criada</TableHead><TableHead>Estado</TableHead></TableRow></TableHeader>
                <TableBody>
                  {reservations.map((r) => (
                    <TableRow key={r.id}><TableCell>{db.clients.find((c) => c.id === r.clientId)?.name}</TableCell><TableCell className="text-muted-foreground">{fmtDate(r.createdAt)}</TableCell><TableCell><ReservationBadge status={r.status} /></TableCell></TableRow>
                  ))}
                  {!reservations.length && <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">Sem reservas.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
        <div className="grid content-start gap-4">
          <ReviewPanel id={p.id} status={p.status} rejectionReason={p.rejectionReason} />
          <Card>
            <CardHeader><CardTitle>Dados privados</CardTitle><CardDescription className="flex items-center gap-1"><Lock className="size-3" /> Só o cliente vê depois de pagar o desbloqueio</CardDescription></CardHeader>
            <CardContent className="grid gap-2 text-sm">
              <div><span className="text-muted-foreground">Proprietário:</span> {owner?.name} ({owner?.email})</div>
              <div className="flex items-center gap-2"><Phone className="size-4 text-muted-foreground" /> {p.phone}</div>
              <div className="flex items-center gap-2"><MapPin className="size-4 text-muted-foreground" /> {p.address}</div>
              <div className="text-xs text-muted-foreground">GPS: {p.lat.toFixed(5)}, {p.lng.toFixed(5)}</div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
