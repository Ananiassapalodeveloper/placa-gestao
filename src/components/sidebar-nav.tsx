"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Building2, CreditCard, KeyRound, LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, Users, CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { logoutAction } from "@/app/actions";

const NAV = [
  { href: "/", label: "Visão geral", icon: LayoutDashboard },
  { href: "/alojamentos", label: "Alojamentos", icon: Building2, badge: "pending" as const },
  { href: "/proprietarios", label: "Proprietários", icon: KeyRound },
  { href: "/utilizadores", label: "Utilizadores", icon: Users },
  { href: "/reservas", label: "Reservas", icon: CalendarCheck },
  { href: "/pagamentos", label: "Pagamentos", icon: CreditCard },
  { href: "/definicoes", label: "Definições", icon: Settings },
];

function Nav({ pending, onNavigate }: { pending: number; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav className="flex flex-1 flex-col gap-1 p-3">
      {NAV.map(({ href, label, icon: Icon, badge }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors", active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}
          >
            <Icon className="size-4" />
            {label}
            {badge === "pending" && pending > 0 && <Badge variant="warning" className="ml-auto">{pending}</Badge>}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex h-14 items-center gap-2 border-b px-5">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground"><ShieldCheck className="size-4" /></span>
      <div className="leading-tight">
        <div className="font-bold tracking-tight">PLACA</div>
        <div className="text-[11px] text-muted-foreground">Painel de gestão</div>
      </div>
    </div>
  );
}

export function Shell({ children, pending, adminName }: { children: React.ReactNode; pending: number; adminName: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r bg-sidebar lg:flex">
        <Brand />
        <Nav pending={pending} />
        <div className="border-t p-3 text-xs text-muted-foreground">Sessão: {adminName}</div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur lg:px-8">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="lg:hidden" aria-label="Menu"><Menu className="size-4" /></Button>
            </SheetTrigger>
            <SheetContent>
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <Brand />
              <Nav pending={pending} onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <form action={logoutAction}>
              <Button variant="outline" size="sm" type="submit"><LogOut /> Sair</Button>
            </form>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
