"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, EyeOff, PauseCircle, PlayCircle, XCircle } from "lucide-react";
import { reviewPropertyAction, setPropertyStatusAction } from "@/app/actions";
import { POLICY_CHECKLIST, REJECTION_PRESETS } from "@/lib/policy";
import type { PropertyStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function ReviewPanel({ id, status, rejectionReason }: { id: string; status: PropertyStatus; rejectionReason?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [checks, setChecks] = useState<boolean[]>(POLICY_CHECKLIST.map(() => false));
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");
  const allOk = checks.every(Boolean);

  const run = (fn: () => Promise<{ error?: string } | { ok: true } | void>, ok: string) =>
    start(async () => {
      const res = await fn();
      if (res && "error" in res && res.error) toast.error(res.error);
      else { toast.success(ok); setRejectOpen(false); router.refresh(); }
    });

  if (status === "pending_review" || status === "rejected") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Revisão de imagens</CardTitle>
          <CardDescription>
            {status === "rejected" ? "Rejeitado — aguarda nova submissão do proprietário. Pode ainda publicar se entretanto estiver conforme." : "O alojamento só fica público depois de confirmar os pontos abaixo."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {status === "rejected" && rejectionReason && <p className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm"><b>Motivo enviado:</b> {rejectionReason}</p>}
          <div className="grid gap-3">
            {POLICY_CHECKLIST.map((text, i) => (
              <div key={i} className="flex items-start gap-3">
                <Checkbox id={`chk${i}`} checked={checks[i]} onCheckedChange={(v) => setChecks((c) => c.map((x, j) => (j === i ? v === true : x)))} className="mt-0.5" />
                <Label htmlFor={`chk${i}`} className="leading-snug font-normal">{text}</Label>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={!allOk || pending} onClick={() => run(() => reviewPropertyAction(id, "approve", { checklistOk: allOk }), "Alojamento publicado.")}>
              <CheckCircle2 /> Publicar
            </Button>
            {status === "pending_review" && (
              <Button variant="destructive" disabled={pending} onClick={() => setRejectOpen(true)}><XCircle /> Rejeitar…</Button>
            )}
          </div>
        </CardContent>
        <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rejeitar alojamento</DialogTitle>
              <DialogDescription>O proprietário vê este motivo na app e pode corrigir as imagens.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-wrap gap-2">
              {REJECTION_PRESETS.map((p) => (
                <Button key={p} type="button" size="sm" variant={reason === p ? "default" : "outline"} onClick={() => setReason(p)}>{p}</Button>
              ))}
            </div>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Descreva o que deve ser corrigido (ex.: foto 2 mostra o letreiro)" rows={4} />
            <DialogFooter>
              <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancelar</Button>
              <Button variant="destructive" disabled={pending || !reason.trim()} onClick={() => run(() => reviewPropertyAction(id, "reject", { reason }), "Alojamento rejeitado.")}>Confirmar rejeição</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Estado de publicação</CardTitle>
        <CardDescription>{status === "public" ? "Visível aos clientes nos resultados." : "Escondido dos clientes."}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {status === "public" && (
          <>
            <Button variant="outline" disabled={pending} onClick={() => run(() => setPropertyStatusAction(id, "paused"), "Alojamento pausado.")}><PauseCircle /> Pausar</Button>
            <Button variant="outline" disabled={pending} onClick={() => run(() => setPropertyStatusAction(id, "pending_review"), "Devolvido a revisão.")}><EyeOff /> Tirar do público e rever</Button>
          </>
        )}
        {status === "paused" && (
          <>
            <Button disabled={pending} onClick={() => run(() => setPropertyStatusAction(id, "public"), "Alojamento reactivado.")}><PlayCircle /> Reactivar</Button>
            <Button variant="outline" disabled={pending} onClick={() => run(() => setPropertyStatusAction(id, "pending_review"), "Devolvido a revisão.")}><EyeOff /> Rever imagens</Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
