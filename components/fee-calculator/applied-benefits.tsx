import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type FeeCalculatorData } from "@/types/fee-calculator";
import {
  formatPreciseCurrency,
  formatNumber,
  formatPeriod,
} from "@/lib/fee-calculator/format";

export function AppliedBenefits({
  period,
  applications,
  disabled,
  onDelete,
}: {
  period: string;
  applications: NonNullable<FeeCalculatorData["benefitApplications"]>;
  disabled: boolean;
  onDelete: (id: string) => void;
}) {
  if (!applications.length) return null;
  return (
    <div className="grid gap-3">
      <h3 className="text-sm font-semibold">
        Beneficios aplicados en {formatPeriod(period)}
      </h3>
      {applications.map((application) => (
        <details
          key={application.id}
          className="border-border rounded-md border p-3 text-sm"
        >
          <summary className="cursor-pointer font-medium">
            {application.costName ? `${application.costName} · ` : "Cuota general · "}
            {application.concept} · {formatNumber(application.percent)}% ·{" "}
            {formatPreciseCurrency(
              application.allocations.reduce(
                (total, allocation) => total + allocation.amount,
                0,
              ),
            )}
          </summary>
          <ul className="text-muted-foreground mt-2 grid gap-1">
            {application.allocations.map((allocation) => (
              <li key={allocation.playerId}>
                {allocation.playerName}: −{formatPreciseCurrency(allocation.amount)}
              </li>
            ))}
          </ul>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            disabled={disabled}
            onClick={() => onDelete(application.id)}
          >
            <Trash2 /> Eliminar beneficio y devolver saldo
          </Button>
        </details>
      ))}
    </div>
  );
}
