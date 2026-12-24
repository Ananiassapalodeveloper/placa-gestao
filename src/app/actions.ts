"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authenticate, COOKIE, requireAdmin, signToken } from "@/lib/auth";
import * as domain from "@/lib/domain";
import { resetDemo, storageMissing } from "@/lib/db";
import type { CategoryKey, ReservationStatus } from "@/lib/types";

const refresh = () => revalidatePath("/", "layout");

export async function loginAction(_: unknown, form: FormData) {
  let res;
  try {
    res = await authenticate(String(form.get("email") ?? ""), String(form.get("password") ?? ""));
  } catch (e) {
    console.error("[placa] login:", e);
    return { error: storageMissing() ? "Falta configurar a base de dados (variável DATABASE_URL na Vercel)." : "Base de dados indisponível. Verifique DATABASE_URL e os registos do servidor." };
  }
  if ("error" in res) return { error: res.error };
  if (res.role !== "admin") return { error: "Esta área é só para a equipa PLACA. Proprietários entram pela app." };
  (await cookies()).set(COOKIE, signToken(res.id, "admin"), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 12 * 3600, secure: process.env.NODE_ENV === "production" });
  redirect("/");
}

export async function logoutAction() {
  (await cookies()).delete(COOKIE);
  redirect("/login");
}

export async function createOwnerAction(input: { name: string; email: string; phone: string }) {
  const a = await requireAdmin();
  const res = await domain.createOwner(input, a.name);
  refresh();
  return "owner" in res && res.owner ? { email: res.owner.email, name: res.owner.name, password: res.password } : { error: res.error ?? "Erro" };
}
export async function resetOwnerPasswordAction(id: string) {
  const a = await requireAdmin();
  const res = await domain.resetOwnerPassword(id, a.name);
  refresh();
  return "owner" in res && res.owner ? { email: res.owner.email, name: res.owner.name, password: res.password } : { error: res.error ?? "Erro" };
}
export async function setOwnerStatusAction(id: string, status: "active" | "suspended") {
  const a = await requireAdmin();
  await domain.setOwnerStatus(id, status, a.name);
  refresh();
}
export async function setClientStatusAction(id: string, status: "active" | "blocked") {
  const a = await requireAdmin();
  await domain.setClientStatus(id, status, a.name);
  refresh();
}
export async function reviewPropertyAction(id: string, decision: "approve" | "reject", opts: { reason?: string; checklistOk?: boolean }) {
  const a = await requireAdmin();
  const res = await domain.reviewProperty(id, decision, opts, { id: a.id, name: a.name });
  refresh();
  return "error" in res ? { error: res.error } : { ok: true };
}
export async function setPropertyStatusAction(id: string, status: "pending_review" | "paused" | "public") {
  const a = await requireAdmin();
  const res = await domain.setPropertyStatus(id, status, a.name);
  refresh();
  return "error" in res ? { error: res.error } : { ok: true };
}
export async function setRoomAvailabilityAction(propertyId: string, roomId: string, available: number) {
  await requireAdmin();
  await domain.setRoomAvailability(propertyId, roomId, available);
  refresh();
}
export async function confirmPaymentAction(id: string) {
  const a = await requireAdmin();
  const res = await domain.confirmPayment({ id }, a.name);
  refresh();
  return "error" in res ? { error: res.error } : { ok: true };
}
export async function setReservationStatusAction(id: string, status: ReservationStatus) {
  const a = await requireAdmin();
  const res = await domain.setReservationStatus(id, status, { admin: a.name });
  refresh();
  return "error" in res ? { error: res.error } : { ok: true };
}
export async function updateSettingsAction(prices: Record<CategoryKey, number>, reservationMinutes: number) {
  const a = await requireAdmin();
  if (reservationMinutes < 5 || Object.values(prices).some((p) => !(p >= 0))) return { error: "Valores inválidos." };
  await domain.updateSettings({ prices, reservationMinutes }, a.name);
  refresh();
  return { ok: true };
}
export async function resetDemoAction() {
  await requireAdmin();
  await resetDemo();
  refresh();
}
