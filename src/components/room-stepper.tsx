"use client";
import { useTransition } from "react";
import { Minus, Plus } from "lucide-react";
import { setRoomAvailabilityAction } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function RoomStepper({ propertyId, roomId, available, total }: { propertyId: string; roomId: string; available: number; total: number }) {
  const [pending, start] = useTransition();
  const set = (n: number) => start(() => setRoomAvailabilityAction(propertyId, roomId, n));
  return (
    <div className="flex items-center gap-2">
      <Button size="icon" variant="outline" className="size-7" disabled={pending || available <= 0} onClick={() => set(available - 1)} aria-label="Menos um quarto"><Minus /></Button>
      <span className="w-14 text-center text-sm tabular-nums">{available} / {total}</span>
      <Button size="icon" variant="outline" className="size-7" disabled={pending || available >= total} onClick={() => set(available + 1)} aria-label="Mais um quarto"><Plus /></Button>
    </div>
  );
}
