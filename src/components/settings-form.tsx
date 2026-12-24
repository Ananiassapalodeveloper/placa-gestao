"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { resetDemoAction, updateSettingsAction } from "@/app/actions";
import { CATEGORIES, type CategoryKey } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function SettingsForm({ prices: initial, minutes: initialMinutes }: { prices: Record<CategoryKey, number>; minutes: number }) {
  const [prices, setPrices] = useState(initial);
  const [minutes, setMinutes] = useState(initialMinutes);
  const [pending, start] = useTransition();
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Preço do desbloqueio</CardTitle>
          <CardDescription>Cobrado por pesquisa. O desbloqueio é permanente.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                const res = await updateSettingsAction(prices, minutes);
                if ("error" in res && res.error) toast.error(res.error); else toast.success("Definições guardadas.");
              });
            }}
          >
            {(Object.keys(CATEGORIES) as CategoryKey[]).map((k) => (
              <div key={k} className="grid grid-cols-[1fr_9rem] items-center gap-3">
                <Label htmlFor={k}>{CATEGORIES[k]}</Label>
                <div className="relative">
                  <Input id={k} type="number" min={0} step={50} value={prices[k]} onChange={(e) => setPrices({ ...prices, [k]: Number(e.target.value) })} className="pr-9 text-right" />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">Kz</span>
                </div>
              </div>
            ))}
            <div className="grid grid-cols-[1fr_9rem] items-center gap-3 border-t pt-4">
              <div>
                <Label htmlFor="min">Tempo para o alojamento confirmar</Label>
                <p className="mt-1 text-xs text-muted-foreground">Passado este tempo a reserva expira.</p>
              </div>
              <div className="relative">
                <Input id="min" type="number" min={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="pr-10 text-right" />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">min</span>
              </div>
            </div>
            <Button type="submit" disabled={pending} className="justify-self-start">Guardar</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Dados de demonstração</CardTitle>
          <CardDescription>Apaga tudo o que foi criado e volta aos dados iniciais. Só para o protótipo.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" disabled={pending} onClick={() => { if (confirm("Repor todos os dados de demonstração?")) start(async () => { await resetDemoAction(); toast.success("Dados repostos."); }); }}>
            <RotateCcw /> Repor dados
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
