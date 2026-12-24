"use client";
import { useState, useTransition } from "react";
import { Ban, CheckCircle2, History } from "lucide-react";
import { toast } from "sonner";
import { setClientStatusAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fmtDate, fmtKz } from "@/lib/utils";

export interface ClientHistory {
  id: string; name: string; email: string; phone: string; status: "active" | "blocked"; createdAt: string;
  reservations: { id: string; property: string; status: string; at: string }[];
  payments: { id: string; category: string; amount: number; status: string; at: string }[];
  searches: { id: string; category: string; zone: string; at: string }[];
}

export function ClientHistoryButton({ c }: { c: ClientHistory }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="flex justify-end gap-2">
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}><History /> Histórico</Button>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => start(async () => {
        await setClientStatusAction(c.id, c.status === "active" ? "blocked" : "active");
        toast.success(c.status === "active" ? "Utilizador bloqueado." : "Utilizador desbloqueado.");
      })}>{c.status === "active" ? <><Ban /> Bloquear</> : <><CheckCircle2 /> Desbloquear</>}</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{c.name}</DialogTitle>
            <DialogDescription>{c.email} · {c.phone} · registado em {fmtDate(c.createdAt, false)}</DialogDescription>
          </DialogHeader>
          <Section title={`Reservas (${c.reservations.length})`}>
            {c.reservations.map((r) => <Row key={r.id} left={r.property} mid={<Badge variant="outline">{r.status}</Badge>} right={fmtDate(r.at)} />)}
          </Section>
          <Section title={`Pagamentos (${c.payments.length})`}>
            {c.payments.map((p) => <Row key={p.id} left={`${p.category} · ${fmtKz(p.amount)}`} mid={<Badge variant="outline">{p.status}</Badge>} right={fmtDate(p.at)} />)}
          </Section>
          <Section title={`Pesquisas (${c.searches.length})`}>
            {c.searches.map((s) => <Row key={s.id} left={`${s.category} em ${s.zone}`} right={fmtDate(s.at)} />)}
          </Section>
        </DialogContent>
      </Dialog>
    </div>
  );
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <div className="grid max-h-40 gap-1 overflow-y-auto text-sm">{children}</div>
    </div>
  );
}
function Row({ left, mid, right }: { left: string; mid?: React.ReactNode; right: string }) {
  return <div className="flex items-center justify-between gap-2 rounded border px-2.5 py-1.5"><span>{left}</span>{mid}<span className="text-xs text-muted-foreground">{right}</span></div>;
}
