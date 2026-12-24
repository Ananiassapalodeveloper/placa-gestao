"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { confirmPaymentAction, setReservationStatusAction } from "@/app/actions";
import { RESERVATION_STATUS, type ReservationStatus } from "@/lib/types";

const NEXT: Record<ReservationStatus, ReservationStatus[]> = {
  requested: ["checked_in", "rejected", "cancelled"], checked_in: ["completed"], completed: [], cancelled: [], rejected: [], expired: [],
};

export function ReservationStatusSelect({ id, status }: { id: string; status: ReservationStatus }) {
  const [pending, start] = useTransition();
  const options = NEXT[status];
  if (!options.length) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <Select
      disabled={pending}
      onValueChange={(v) => start(async () => {
        const res = await setReservationStatusAction(id, v as ReservationStatus);
        if ("error" in res && res.error) toast.error(res.error); else toast.success("Reserva actualizada.");
      })}
    >
      <SelectTrigger className="h-8 w-40"><SelectValue placeholder="Alterar estado" /></SelectTrigger>
      <SelectContent>{options.map((o) => <SelectItem key={o} value={o}>{RESERVATION_STATUS[o]}</SelectItem>)}</SelectContent>
    </Select>
  );
}

export function ConfirmPaymentButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <Button size="sm" variant="outline" disabled={pending} onClick={() => start(async () => {
      const res = await confirmPaymentAction(id);
      if ("error" in res && res.error) toast.error(res.error); else toast.success("Pagamento confirmado — alojamentos desbloqueados para o cliente.");
    })}><Check /> Confirmar (simular gateway)</Button>
  );
}
