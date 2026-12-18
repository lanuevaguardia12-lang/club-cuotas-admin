import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PlayerDirectoryItem } from "@/types/players";
import { Mail, Phone, UsersRound, type LucideIcon } from "lucide-react";

export function DirectoryMetrics({ players }: { players: PlayerDirectoryItem[] }) {
  const withContact = players.filter((player) => player.phone || player.email).length;
  const withEmail = players.filter((player) => player.email).length;

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <MetricCard
        icon={UsersRound}
        label="Total jugadores"
        value={String(players.length)}
        detail="ABM de la app"
      />
      <MetricCard
        icon={Mail}
        label="Con email"
        value={String(withEmail)}
        detail="Contacto digital"
      />
      <MetricCard
        icon={Phone}
        label="Con contacto"
        value={String(withContact)}
        detail="Teléfono o email"
      />
    </div>
  );
}

function MetricCard({
  detail,
  icon: Icon,
  label,
  value,
}: {
  detail: string;
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-muted-foreground text-sm font-medium">
          {label}
        </CardTitle>
        <div className="bg-primary/10 text-primary rounded-md p-2">
          <Icon className="size-4" aria-hidden="true" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold">{value}</div>
        <p className="text-muted-foreground mt-1 text-sm">{detail}</p>
      </CardContent>
    </Card>
  );
}
