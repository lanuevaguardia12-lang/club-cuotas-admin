import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { saveFeeCalculatorCost } from "@/app/(dashboard)/fee-calculator/actions";
import { type FeeCalculatorCost, type FeeCalculatorData } from "@/types/fee-calculator";
import {
  findEquivalentCostForPeriod,
  getRepeatablePeriods,
} from "@/lib/fee-calculator/cost-selection";

export function useRepeatCosts(
  data: FeeCalculatorData,
  repeatableCosts: FeeCalculatorCost[],
  setLoadingMessage: (message: string) => void,
) {
  const router = useRouter();
  const [repeatMonths, setRepeatMonths] = useState<string[]>([]);
  const [repeatMessage, setRepeatMessage] = useState("");
  const [isRepeating, setIsRepeating] = useState(false);
  const repeatablePeriods = useMemo(
    () => getRepeatablePeriods(data.period),
    [data.period],
  );
  function toggleRepeatMonth(period: string) {
    setRepeatMonths((current) =>
      current.includes(period)
        ? current.filter((item) => item !== period)
        : [...current, period],
    );
  }

  async function handleRepeatStructure() {
    if (repeatMonths.length === 0 || repeatableCosts.length === 0) {
      return;
    }

    setIsRepeating(true);
    setLoadingMessage("Repitiendo estructura de costos...");
    setRepeatMessage("");

    try {
      for (const period of repeatMonths) {
        for (const cost of repeatableCosts) {
          const existingCost = findEquivalentCostForPeriod(data.costs, cost, period);

          await saveFeeCalculatorCost({
            id: existingCost?.id,
            name: cost.name,
            type: cost.type,
            period,
            amount: cost.amount,
            splitBetween: cost.splitBetween,
            assignedPlayerIds: cost.assignedPlayerIds,
            forecastUnits: cost.forecastUnits,
            notes: cost.notes,
          });
        }
      }

      setRepeatMessage("Estructura repetida");
      setRepeatMonths([]);
      router.refresh();
      window.setTimeout(() => setRepeatMessage(""), 2500);
    } finally {
      setIsRepeating(false);
      setLoadingMessage("");
    }
  }

  return {
    repeatablePeriods,
    repeatMonths,
    repeatMessage,
    isRepeating,
    toggleRepeatMonth,
    handleRepeatStructure,
  };
}
