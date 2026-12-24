import { requireAdmin } from "@/lib/auth";
import { getDb, storageMissing } from "@/lib/db";
import { Shell } from "@/components/sidebar-nav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (storageMissing()) {
    return (
      <div className="mx-auto mt-20 max-w-xl rounded-xl border bg-card p-6 shadow-xs">
        <h1 className="text-lg font-semibold">Falta ligar a base de dados</h1>
        <p className="mt-2 text-sm text-muted-foreground">Na Vercel o disco é só de leitura, por isso o painel precisa de Postgres. No projecto da Vercel: <b>Storage → Create Database → Neon</b> (liga-o ao projecto) ou defina a variável <code>DATABASE_URL</code>. Defina também <code>PLACA_SECRET</code> e <code>PLACA_WEBHOOK_SECRET</code>. Depois faça <b>Redeploy</b>.</p>
      </div>
    );
  }
  const admin = await requireAdmin();
  const pending = (await getDb()).properties.filter((p) => p.status === "pending_review").length;
  return <Shell pending={pending} adminName={admin.name}>{children}</Shell>;
}
