import { type FixtureTab, buildFixtureHref } from "@/lib/fixture/navigation";
import { type LeagueFixtureData } from "@/types/fixture";
import { NavigationLink } from "@/components/ui/navigation-link";
import { cn } from "@/lib/utils";

export function FixtureTabNav({
  activeTab,
  data,
  selectedRoundKeys,
  selectedTeamNames,
}: {
  activeTab: FixtureTab;
  data: LeagueFixtureData;
  selectedRoundKeys: string[];
  selectedTeamNames: string[];
}) {
  const tabs: Array<{ label: string; value: FixtureTab }> = [
    { label: "Resumen", value: "resumen" },
    { label: "Posiciones", value: "posiciones" },
    { label: "Fixture", value: "fixture" },
    { label: "Goleadores", value: "goleadores" },
    { label: "Valla menos vencida", value: "valla" },
  ];

  return (
    <nav className="border-border bg-card flex max-w-full min-w-0 gap-1 overflow-x-auto rounded-lg border p-1">
      {tabs.map((tab) => (
        <NavigationLink
          key={tab.value}
          href={buildFixtureHref(data, tab.value, selectedRoundKeys, selectedTeamNames)}
          loadingMessage={`Cargando ${tab.label}...`}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
            activeTab === tab.value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {tab.label}
        </NavigationLink>
      ))}
    </nav>
  );
}
