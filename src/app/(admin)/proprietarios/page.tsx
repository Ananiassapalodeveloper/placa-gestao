import Link from "next/link";
import { getDb } from "@/lib/db";
import { fmtDate } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { CreateOwnerDialog, OwnerRowActions } from "@/components/owner-controls";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function Owners() {
  const db = await getDb();
  return (
    <>
      <PageHeader title="Proprietários" description="Contas criadas pela equipa PLACA. Só estes utilizadores entram na área de proprietário da app.">
        <CreateOwnerDialog />
      </PageHeader>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Nome</TableHead><TableHead>Email</TableHead><TableHead>Telefone</TableHead><TableHead>Alojamentos</TableHead><TableHead>Criado</TableHead><TableHead>Estado</TableHead><TableHead /></TableRow>
          </TableHeader>
          <TableBody>
            {db.owners.map((o) => {
              const props = db.properties.filter((p) => p.ownerId === o.id);
              return (
                <TableRow key={o.id}>
                  <TableCell className="font-medium">{o.name}</TableCell>
                  <TableCell>{o.email}</TableCell>
                  <TableCell>{o.phone}</TableCell>
                  <TableCell>
                    <Link href="/alojamentos" className="hover:underline">{props.length}</Link>
                    <span className="text-muted-foreground"> ({props.filter((p) => p.status === "public").length} públicos)</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{fmtDate(o.createdAt, false)}</TableCell>
                  <TableCell>
                    {o.status === "active" ? <Badge variant="success">Activo</Badge> : <Badge variant="destructive">Suspenso</Badge>}
                    {o.mustChangePassword && <Badge variant="warning" className="ml-1">Aguarda 1.º acesso</Badge>}
                  </TableCell>
                  <TableCell><OwnerRowActions id={o.id} status={o.status} phone={o.phone} /></TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
