import { CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { type PlayerMonthPaymentStatus, type PlayerYearMonth } from "@/types/dashboard";

export const monthStatusLabels: Record<PlayerMonthPaymentStatus, string> = {
  paid: "Pagada",
  unpaid: "Pendiente",
};

const monthStatusVariants: Record<PlayerMonthPaymentStatus, "success" | "danger"> = {
  paid: "success",
  unpaid: "danger",
};

export function MonthStatusBadge({
  currentPeriod,
  month,
}: {
  currentPeriod: string;
  month: PlayerYearMonth;
}) {
  if (month.period > currentPeriod && month.status === "unpaid") {
    return <Badge variant="outline">Cuota futura</Badge>;
  }

  if (month.quotaStatus === "undefined") {
    return <Badge variant="warning">Cuota sin definir</Badge>;
  }

  const Icon = month.status === "paid" ? CheckCircle2 : XCircle;

  return (
    <Badge variant={monthStatusVariants[month.status]} className="gap-1.5">
      <Icon className="size-3.5" />
      {monthStatusLabels[month.status]}
    </Badge>
  );
}
