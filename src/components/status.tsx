import { Badge } from "@/components/ui/badge";
import { PAYMENT_STATUS, PROPERTY_STATUS, RESERVATION_STATUS, type PaymentStatus, type PropertyStatus, type ReservationStatus } from "@/lib/types";

export function PropertyBadge({ status }: { status: PropertyStatus }) {
  const v = { pending_review: "warning", public: "success", rejected: "destructive", paused: "secondary" } as const;
  return <Badge variant={v[status]}>{PROPERTY_STATUS[status]}</Badge>;
}
export function ReservationBadge({ status }: { status: ReservationStatus }) {
  const v = { requested: "warning", checked_in: "success", completed: "secondary", cancelled: "outline", rejected: "destructive", expired: "outline" } as const;
  return <Badge variant={v[status]}>{RESERVATION_STATUS[status]}</Badge>;
}
export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const v = { pending: "warning", confirmed: "success", expired: "outline" } as const;
  return <Badge variant={v[status]}>{PAYMENT_STATUS[status]}</Badge>;
}
