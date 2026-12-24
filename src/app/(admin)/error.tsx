"use client";
import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="mx-auto mt-16 max-w-lg rounded-xl border bg-card p-6 text-center shadow-xs">
      <AlertTriangle className="mx-auto mb-3 size-8 text-warning" />
      <h1 className="text-lg font-semibold">Não foi possível carregar esta página</h1>
      <p className="mt-2 text-sm text-muted-foreground">Procure no terminal onde corre <code>npm run dev</code> a linha de erro com este código:</p>
      <p className="mt-2 font-mono text-sm">{error.digest ?? "—"}</p>
      {process.env.NODE_ENV !== "production" && <pre className="mt-3 overflow-auto rounded-md bg-muted p-3 text-left text-xs whitespace-pre-wrap">{error.message}</pre>}
      <Button className="mt-4" onClick={reset}>Tentar de novo</Button>
    </div>
  );
}
