import type { PushSubscriptionRecord } from "@/types/premium";
import type { IDataService } from "@/services/IDataService";

/** El índice dura sólo un envío. Conserva el primer registro de cada dispositivo activo por destinatario. */
function indexDevices(records: PushSubscriptionRecord[], key: "userId" | "playerId") {
  const groups = new Map<string, PushSubscriptionRecord[]>();
  for (const record of records) {
    const id = record[key];
    if (!id || record.active === false) continue;
    const devices = groups.get(id) ?? [];
    if (!devices.some((d) => d.endpoint === record.endpoint)) devices.push(record);
    groups.set(id, devices);
  }
  return groups;
}
export function groupSubscriptionsByPlayer(records: PushSubscriptionRecord[]) {
  return indexDevices(records, "playerId");
}
export function groupSubscriptionsByUser(records: PushSubscriptionRecord[]) {
  return indexDevices(records, "userId");
}
export function mergeSubscriptions(...groups: PushSubscriptionRecord[][]) {
  const endpoints = new Set<string>();
  return groups.flat().filter((device) => {
    if (endpoints.has(device.endpoint)) return false;
    endpoints.add(device.endpoint);
    return true;
  });
}
/** Evita consultar la base cuando todas las cuotas ya fueron pagadas o notificadas. */
export function playerDevices(service: Pick<IDataService, "getPushSubscriptions">) {
  let index: Map<string, PushSubscriptionRecord[]> | undefined;
  return async (playerId: string) => {
    index ??= groupSubscriptionsByPlayer(await service.getPushSubscriptions());
    return index.get(playerId) ?? [];
  };
}
export function countRecipientsWithSubscriptions(
  recipients: Map<string, { userSubscriptions: PushSubscriptionRecord[] }>,
) {
  return [...recipients.values()].filter(
    (recipient) => recipient.userSubscriptions.length > 0,
  ).length;
}
