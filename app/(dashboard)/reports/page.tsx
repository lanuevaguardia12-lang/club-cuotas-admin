import { SectionHeader } from "@/components/layout/section-header";

import { ExportPanel } from "@/components/reports/export-panel";

export default function ReportsPage() {
  return (
    <main className="grid gap-6">
      <SectionHeader
        eyebrow="Reportes"
        title="Exportaciones"
        description="Descargá información operativa y financiera en Excel, CSV o PDF."
      />

      <ExportPanel />
    </main>
  );
}
