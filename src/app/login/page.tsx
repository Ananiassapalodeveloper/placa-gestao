"use client";
import { useActionState } from "react";
import { ShieldCheck } from "lucide-react";
import { loginAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/theme-toggle";

export default function LoginPage() {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <div className="relative grid min-h-screen place-items-center p-4">
      <div className="absolute top-4 right-4"><ThemeToggle /></div>
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <span className="mb-2 grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground"><ShieldCheck className="size-6" /></span>
          <CardTitle className="text-xl">PLACA · Painel</CardTitle>
          <CardDescription>Acesso reservado à equipa de gestão</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={action} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" defaultValue="admin@placa.ao" required autoComplete="username" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Palavra-passe</Label>
              <Input id="password" name="password" type="password" defaultValue="admin123" required autoComplete="current-password" />
            </div>
            {state?.error && <p className="text-sm text-destructive" role="alert">{state.error}</p>}
            <Button type="submit" disabled={pending}>{pending ? "A entrar…" : "Entrar"}</Button>
            <p className="text-center text-xs text-muted-foreground">Demonstração: admin@placa.ao / admin123</p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
