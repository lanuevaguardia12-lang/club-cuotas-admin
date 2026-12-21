import { type LeagueMatchStatus } from "@/types/fixture";
import { Clock3, CheckCircle2, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function StatusBadge({ status }: { status: LeagueMatchStatus }) {
  const config = {
    pending: {
      label: "Pendiente",
      icon: Clock3,
      variant: "secondary" as const,
    },
    played: {
      label: "Finalizado",
      icon: CheckCircle2,
      variant: "success" as const,
    },
    "without-result": {
      label: "Sin resultado",
      icon: AlertTriangle,
      variant: "warning" as const,
    },
  }[status];
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className="w-fit gap-1.5">
      <Icon className="size-3.5" />
      {config.label}
    </Badge>
  );
}
