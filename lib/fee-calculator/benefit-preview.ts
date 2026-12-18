import { planFundraisingBenefit, roundMoney } from "@/lib/fundraising";
import { type FeeCalculatorData } from "@/types/fee-calculator";
import { parseLocalizedNumberInput } from "@/lib/fee-calculator/parse-localized-number-input";

/** Solo simula descuentos cuando el formulario está abierto. La selección general reutiliza el plan completo. */
export function buildBenefitPreview({
  data,
  sourceId,
  costId,
  percent,
  open,
  playerIds,
}: {
  data: FeeCalculatorData;
  sourceId: string;
  costId: string;
  percent: string;
  open: boolean;
  playerIds?: string[];
}) {
  const numericPercent = Number(parseLocalizedNumberInput(percent));
  const validPercent =
    Number.isFinite(numericPercent) && numericPercent > 0 && numericPercent <= 100;
  const planInput = {
    fundraisingId: sourceId,
    costId: costId || undefined,
    period: data.period,
    percent: validPercent ? numericPercent : 0,
  };

  const all = open ? planFundraisingBenefit(data, planInput).previews : [];
  const eligiblePreviews = all.filter((player) => player.discount > 0);
  const previews =
    open && playerIds
      ? planFundraisingBenefit(data, { ...planInput, playerIds }).previews
      : all;
  const totalDiscount = roundMoney(
    previews.reduce((total, preview) => total + preview.discount, 0),
  );
  return { eligiblePreviews, previews, totalDiscount, validPercent, numericPercent };
}
