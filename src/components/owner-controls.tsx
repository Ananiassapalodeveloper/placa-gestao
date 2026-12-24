"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Copy, KeyRound, MessageCircle, Pause, Play, UserPlus } from "lucide-react";
import { createOwnerAction, resetOwnerPasswordAction, setOwnerStatusAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Creds { name: string; email: string; password: string }

const waLink = (phone: string, text: string) => {
  const d = phone.replace(/\D/g, "");
  return `https://wa.me/${d.length === 9 ? "244" + d : d}?text=${encodeURIComponent(text)}`;
};
const message = (c: Creds) =>
  `Olá ${c.name}! A sua conta de proprietário na PLACA foi criada.\n\nEmail: ${c.email}\nPalavra-passe temporária: ${c.password}\n\nAbra a app PLACA e entre com estes dados. Depois de entrar, regista o seu alojamento: as fotografias passam por uma revisão (sem nome, morada ou contactos) antes de ficar público.`;

function CredentialsDialog({ creds, phone, onClose }: { creds: Creds | null; phone: string; onClose: () => void }) {
  return (
    <Dialog open={!!creds} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Credenciais para enviar</DialogTitle>
          <DialogDescription>A palavra-passe só aparece agora. Envie ao proprietário; ele deve alterá-la no primeiro acesso.</DialogDescription>
        </DialogHeader>
        {creds && (
          <pre className="rounded-md border bg-muted p-3 text-sm whitespace-pre-wrap">{message(creds)}</pre>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => { navigator.clipboard.writeText(creds ? message(creds) : ""); toast.success("Mensagem copiada."); }}><Copy /> Copiar</Button>
          {creds && <Button asChild><a href={waLink(phone, message(creds))} target="_blank" rel="noreferrer"><MessageCircle /> Enviar por WhatsApp</a></Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CreateOwnerDialog() {
  const [open, setOpen] = useState(false);
  const [creds, setCreds] = useState<Creds | null>(null);
  const [phone, setPhone] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <Button onClick={() => setOpen(true)}><UserPlus /> Novo proprietário</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar conta de proprietário</DialogTitle>
            <DialogDescription>Os proprietários não se registam sozinhos. Criamos a conta e enviamos os dados de acesso.</DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const input = { name: String(f.get("name")), email: String(f.get("email")), phone: String(f.get("phone")) };
              start(async () => {
                const res = await createOwnerAction(input);
                if ("error" in res && res.error) return void toast.error(res.error);
                setPhone(input.phone);
                setCreds(res as Creds);
                setOpen(false);
              });
            }}
          >
            <div className="grid gap-2"><Label htmlFor="name">Nome</Label><Input id="name" name="name" required placeholder="Ex.: Maria Pedro" /></div>
            <div className="grid gap-2"><Label htmlFor="email">Email (será o utilizador de acesso)</Label><Input id="email" name="email" type="email" required /></div>
            <div className="grid gap-2"><Label htmlFor="phone">Telefone / WhatsApp</Label><Input id="phone" name="phone" required placeholder="923 000 000" /></div>
            <DialogFooter><Button type="submit" disabled={pending}>{pending ? "A criar…" : "Criar conta"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <CredentialsDialog creds={creds} phone={phone} onClose={() => setCreds(null)} />
    </>
  );
}

export function OwnerRowActions({ id, status, phone }: { id: string; status: "active" | "suspended"; phone: string }) {
  const [creds, setCreds] = useState<Creds | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex justify-end gap-2">
      <Button size="sm" variant="outline" disabled={pending} onClick={() => start(async () => {
        const res = await resetOwnerPasswordAction(id);
        if ("error" in res && res.error) toast.error(res.error); else setCreds(res as Creds);
      })}><KeyRound /> Nova palavra-passe</Button>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => start(async () => {
        await setOwnerStatusAction(id, status === "active" ? "suspended" : "active");
        toast.success(status === "active" ? "Proprietário suspenso (alojamentos pausados)." : "Proprietário reactivado.");
      })}>{status === "active" ? <><Pause /> Suspender</> : <><Play /> Reactivar</>}</Button>
      <CredentialsDialog creds={creds} phone={phone} onClose={() => setCreds(null)} />
    </div>
  );
}
