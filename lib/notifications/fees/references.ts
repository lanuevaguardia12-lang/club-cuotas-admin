import "server-only";

export function buildDefinedFeeReferenceId(playerId: string, period: string) {
  return `fee-defined:${playerId}:${period}`;
}

/** Normaliza también las referencias anteriores que llevaban un sufijo por envío. */
export function indexFeeReferences(notifications: { referenceId?: string }[]) {
  const ids = new Set<string>();
  for (const { referenceId } of notifications) {
    if (!referenceId) continue;
    if (referenceId.startsWith("fee-defined:")) {
      ids.add(referenceId.replace(/^(fee-defined:.+?:\d{4}-\d{2}):.*$/, "$1"));
    } else ids.add(referenceId);
  }
  return ids;
}
