import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PaymentAliasCopyButton } from "@/components/players/payment-alias-copy-button";
import { PaymentFormButton } from "@/components/players/payment-form-button";
import { PaymentFormHelpVideo } from "@/components/players/payment-form-help-video";
import { FeePanel } from "@/components/my-fee/fee-panel";
import { getCurrentPeriod } from "@/lib/player-profile";
import { isPayablePendingMonth } from "@/lib/player-payment/months";
import type { PlayerProfile } from "@/types/dashboard";

export function HomeFeeCard({
  profile,
  alias,
}: {
  profile: PlayerProfile;
  alias: string;
}) {
  const period = getCurrentPeriod();
  const month = getLatestQuotaMonth(profile, period);
  const canPay = month && isPayablePendingMonth(month, period);
  return (
    <FeePanel month={month} currentPeriod={period}>
      {month?.quotaStatus === "undefined" && (
        <p className="text-muted-foreground text-sm">
          {month.quotaStatusReason || "Cuota sin definir"}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {canPay && (
          <PaymentFormButton
            className="h-10 w-full sm:w-auto sm:flex-1"
            period={month.period}
            playerName={profile.name}
          />
        )}

        <PaymentAliasCopyButton alias={alias} className="flex-1" />
        <Button
          asChild
          className="flex-1"
          variant={canPay || alias.trim() ? "outline" : "default"}
        >
          <Link href="/mi-cuota">
            Ver mi cuota
            <ArrowRight />
          </Link>
        </Button>
      </div>
      <PaymentFormHelpVideo />
    </FeePanel>
  );
}

function getLatestQuotaMonth(profile: PlayerProfile, currentPeriod: string) {
  const sortedMonths = [...profile.months].sort((left, right) =>
    right.period.localeCompare(left.period),
  );

  return (
    profile.months.find((month) => month.period === currentPeriod) ??
    sortedMonths.find((month) => month.amountValue > 0 || month.amount !== "-") ??
    sortedMonths[0]
  );
}
