import { SectionHeader } from "@/components/layout/section-header";
import { ClubSettingsPanel } from "@/components/settings/club-settings-panel";
import { getDataService } from "@/services/data-service";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settingsData = await getDataService().getAppSettings();

  return (
    <main className="grid gap-6">
      <SectionHeader
        eyebrow="Administración"
        title="Configuración"
        description="Ajustes operativos del club."
      />

      <ClubSettingsPanel initialSettings={settingsData.settings} />

      {settingsData.source.status === "error" ? (
        <section className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-4 text-sm">
          {settingsData.source.message}
        </section>
      ) : null}
    </main>
  );
}
