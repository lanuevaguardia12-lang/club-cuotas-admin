import { type OutcomeKind } from "@/lib/fixture/team-form";

export function getOutcomeClassName(kind: OutcomeKind) {
  return {
    draw: "bg-yellow-100 text-yellow-900 dark:bg-yellow-950 dark:text-yellow-200",
    loss: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
    none: "bg-muted text-muted-foreground",
    win: "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200",
  }[kind];
}
