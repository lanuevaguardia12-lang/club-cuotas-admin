import { SectionHeader } from "@/components/layout/section-header";
import { redirect } from "next/navigation";

import { SurveyManager } from "@/components/surveys/survey-manager";
import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { attendanceToday } from "@/lib/match-attendance";
import { AnnualMvpStore } from "@/services/database/annual-mvp-store";

export default async function SurveysPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "surveys:manage")) redirect("/");

  const surveys = await new AnnualMvpStore().list().catch(() => null);

  return (
    <main className="grid min-w-0 gap-6">
      <SectionHeader eyebrow="Club" title="Encuestas" />
      <SurveyManager
        currentYear={Number(attendanceToday().slice(0, 4))}
        surveys={surveys}
      />
    </main>
  );
}
