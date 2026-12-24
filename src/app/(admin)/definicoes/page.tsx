import { getDb } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { SettingsForm } from "@/components/settings-form";

export default async function SettingsPage() {
  const { settings } = await getDb();
  return (
    <>
      <PageHeader title="Definições" description="Preços e regras usados pela app." />
      <SettingsForm prices={settings.prices} minutes={settings.reservationMinutes} />
    </>
  );
}
