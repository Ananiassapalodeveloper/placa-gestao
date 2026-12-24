export type CategoryKey = "hospedaria" | "hotel" | "residencial" | "casa_passagem" | "esplanada";
export const CATEGORIES: Record<CategoryKey, string> = {
  hospedaria: "Hospedaria",
  hotel: "Hotel",
  residencial: "Residencial",
  casa_passagem: "Casa de passagem",
  esplanada: "Esplanada",
};
export const ZONES = ["Viana", "Talatona", "Maianga", "Ingombota", "Kilamba", "Cazenga", "Rangel", "Samba"] as const;

export type PropertyStatus = "pending_review" | "public" | "rejected" | "paused";
export const PROPERTY_STATUS: Record<PropertyStatus, string> = {
  pending_review: "Em revisão",
  public: "Público",
  rejected: "Rejeitado",
  paused: "Pausado",
};

export type ReservationStatus = "requested" | "checked_in" | "completed" | "cancelled" | "rejected" | "expired";
export const RESERVATION_STATUS: Record<ReservationStatus, string> = {
  requested: "Solicitada",
  checked_in: "Hospedado",
  completed: "Concluída",
  cancelled: "Cancelada",
  rejected: "Recusada",
  expired: "Expirada",
};

export type PaymentStatus = "pending" | "confirmed" | "expired";
export const PAYMENT_STATUS: Record<PaymentStatus, string> = { pending: "Pendente", confirmed: "Confirmado", expired: "Expirado" };
export type PaymentMethod = "multicaixa_express" | "reference";
export const PAYMENT_METHOD: Record<PaymentMethod, string> = { multicaixa_express: "Multicaixa Express", reference: "Referência" };

export interface Admin { id: string; name: string; email: string; passwordHash: string }
export interface Client { id: string; name: string; phone: string; email: string; passwordHash: string; status: "active" | "blocked"; acceptedTermsVersion: string; createdAt: string }
export interface Owner { id: string; name: string; email: string; phone: string; passwordHash: string; status: "active" | "suspended"; mustChangePassword: boolean; createdAt: string; createdBy: string }
export interface Room { id: string; name: string; price: number; total: number; available: number }
export interface Property {
  id: string; ownerId: string; name: string; category: CategoryKey; zone: string; address: string;
  lat: number; lng: number; phone: string; images: string[]; rooms: Room[];
  status: PropertyStatus; rejectionReason?: string; reviewedAt?: string; reviewedBy?: string;
  submittedAt: string; createdAt: string;
}
export interface Reservation { id: string; clientId: string; propertyId: string; roomId: string; status: ReservationStatus; createdAt: string; expiresAt: string; updatedAt: string }
export interface Payment { id: string; clientId: string; searchId: string; category: CategoryKey; amount: number; method: PaymentMethod; status: PaymentStatus; reference: string; createdAt: string; confirmedAt?: string }
export interface Search { id: string; clientId: string; category: CategoryKey; zone: string; results: number; createdAt: string }
export interface Audit { id: string; at: string; actor: string; action: string; target: string }
export interface Settings { prices: Record<CategoryKey, number>; reservationMinutes: number; termsVersion: string }

export interface DB {
  admins: Admin[]; clients: Client[]; owners: Owner[]; properties: Property[];
  reservations: Reservation[]; payments: Payment[]; searches: Search[]; audit: Audit[]; settings: Settings;
}
