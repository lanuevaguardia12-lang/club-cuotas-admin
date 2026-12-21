import type { PlayerRecord } from "@/types/players";
import type { FeeCalculatorCost } from "@/types/fee-calculator";
import type { FundraisingBenefitApplication } from "@/types/fundraising";
import { createId } from "@/services/database/records/shared/id";
import { calculatePlayerCostShare } from "@/services/database/fee-calculator/cost-share";
import { roundMoney } from "@/lib/fundraising";

/** Revierte las aplicaciones vigentes y conserva como máximo la nueva parte de cada jugador. */
export function reconcileCostBenefits(
  cost: FeeCalculatorCost,
  players: PlayerRecord[],
  linked: FundraisingBenefitApplication[],
) {
  const shares = new Map(
    players.map((player) => [
      player.id,
      cost.active && cost.type === "custom"
        ? roundMoney(
            calculatePlayerCostShare(
              cost,
              [cost],
              [],
              cost.startPeriod,
              "forecast",
              player,
            ),
          )
        : 0,
    ]),
  );
  const remaining = new Map(shares);
  const now = new Date().toISOString();
  const events: FundraisingBenefitApplication[] = linked.map((application) => ({
    ...application,
    id: createId("benefit-reversal"),
    reversalOf: application.id,
    createdAt: now,
  }));
  for (const original of linked) {
    if (original.period !== cost.startPeriod) continue;
    const allocations = original.allocations.flatMap((allocation) => {
      const amount = roundMoney(
        Math.min(allocation.amount, remaining.get(allocation.playerId) ?? 0),
      );
      remaining.set(
        allocation.playerId,
        roundMoney((remaining.get(allocation.playerId) ?? 0) - amount),
      );
      return amount > 0 ? [{ ...allocation, amount }] : [];
    });
    if (allocations.length)
      events.push({
        ...original,
        id: createId("benefit"),
        createdAt: now,
        costName: cost.name,
        costAmounts: Object.fromEntries(shares),
        allocations,
      });
  }

  return events;
}
