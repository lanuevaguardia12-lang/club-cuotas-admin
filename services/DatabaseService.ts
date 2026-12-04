import "server-only";

import { randomUUID } from "node:crypto";

import { DEFAULT_APP_SETTINGS, normalizeAppSettings } from "@/lib/app-settings";
import { DataServiceError } from "@/services/data-service-error";
import { GoogleSheetsService } from "@/services/GoogleSheetsService";
import { AppRecordStore } from "@/services/database/app-record-store";
import { financeDatabaseEnabled, FinanceStore } from "@/services/database/finance-store";
import type { IDataService } from "@/services/IDataService";
import type { AuthUser } from "@/types/auth";
import type {
  AccountAuthOverride,
  AccountUser,
  CreateAccountUserInput,
  CreateFanAccountInput,
  UpdateAccountPasswordInput,
  UpdateAccountProfileInput,
} from "@/types/account";
import type { AppSettingsData, UpdateAppSettingsInput } from "@/types/settings";
import type {
  AuditEvent,
  AppLogEntry,
  AppNotification,
  CreateAuditEventInput,
  CreateNotificationInput,
  CreateReminderJobInput,
  NotificationDeliveryUpdate,
  PaymentRecord,
  PremiumData,
  PushSubscriptionInput,
  PushSubscriptionRecord,
  ReminderJob,
  UpdateReminderJobStatusInput,
  UpsertPaymentRecordInput,
} from "@/types/premium";

/** PostgreSQL-backed app service. GoogleSheetsService is used only as a set of
 * existing domain calculations whose PostgreSQL branches are selected by the
 * three mandatory source flags; app operations without those branches are
 * implemented directly against private database stores below. */
export class DatabaseService implements IDataService {
  private readonly engine = new GoogleSheetsService();
  private readonly records = new AppRecordStore();

  constructor() {
    const missing = [
      ["DIRECTORY_DATA_SOURCE", process.env.DIRECTORY_DATA_SOURCE],
      ["FINANCE_DATA_SOURCE", process.env.FINANCE_DATA_SOURCE],
      ["MATCHES_DATA_SOURCE", process.env.MATCHES_DATA_SOURCE],
    ]
      .filter(([, source]) => source !== "postgresql")
      .map(([name]) => name);
    if (missing.length)
      throw new DataServiceError(
        `PostgreSQL no está completamente habilitado: ${missing.join(", ")}.`,
        "CONFIGURATION_ERROR",
      );
  }

  async getAppSettings(): Promise<AppSettingsData> {
    const settings = await this.records.find<UpdateAppSettingsInput>("settings", "club");
    return {
      settings: settings ?? DEFAULT_APP_SETTINGS,
      source: {
        provider: "postgresql",
        status: settings ? "ready" : "empty",
        message: settings
          ? "Configuración obtenida desde PostgreSQL."
          : "Se usa la configuración inicial.",
        cachedAt: new Date().toISOString(),
        revalidateSeconds: 300,
      },
    };
  }

  async updateAppSettings(input: UpdateAppSettingsInput): Promise<void> {
    await this.records.save("settings", "club", normalizeAppSettings(input));
  }

  getAccountProfile(user: AuthUser) {
    return this.engine.getAccountProfile(user);
  }

  updateAccountProfile(input: UpdateAccountProfileInput) {
    return this.engine.updateAccountProfile(input);
  }

  updateAccountPassword(input: UpdateAccountPasswordInput) {
    return this.engine.updateAccountPassword(input);
  }

  createAccountUser(input: CreateAccountUserInput) {
    return this.engine.createAccountUser(input);
  }

  createFanAccount(input: CreateFanAccountInput) {
    return this.engine.createFanAccount(input);
  }

  getAccountUsers(): Promise<AccountUser[]> {
    return this.engine.getAccountUsers();
  }

  getAccountAuthOverride(
    userId: string,
    username: string,
  ): Promise<AccountAuthOverride | null> {
    return this.engine.getAccountAuthOverride(userId, username);
  }

  getAccountAuthByUsername(username: string): Promise<AccountAuthOverride | null> {
    return this.engine.getAccountAuthByUsername(username);
  }

  getDashboardData(period?: string) {
    return this.engine.getDashboardData(period);
  }

  getDashboardDataForPeriods(periods: string[]) {
    return this.engine.getDashboardDataForPeriods(periods);
  }

  deleteFundraisingBenefit(applicationId: string) {
    return this.engine.deleteFundraisingBenefit(applicationId);
  }

  applyFundraisingBenefit(
    input: import("@/types/fundraising").ApplyFundraisingBenefitInput,
  ) {
    return this.engine.applyFundraisingBenefit(input);
  }

  getCashFlowData(period?: string) {
    return this.engine.getCashFlowData(period);
  }

  createPlayerQuotaExpense(
    input: import("@/types/player-expenses").CreatePlayerQuotaExpenseInput,
    actor: { id: string; name: string },
  ) {
    return this.engine.createPlayerQuotaExpense(input, actor);
  }

  getPlayerQuotaExpenses() {
    return this.engine.getPlayerQuotaExpenses();
  }

  updatePlayerQuotaExpense(
    id: string,
    input: import("@/types/player-expenses").CreatePlayerQuotaExpenseInput,
    actor: { id: string; name: string },
  ) {
    return this.engine.updatePlayerQuotaExpense(id, input, actor);
  }

  deletePlayerQuotaExpense(id: string) {
    return this.engine.deletePlayerQuotaExpense(id);
  }

  getPlayerPaymentData(user: AuthUser) {
    return this.engine.getPlayerPaymentData(user);
  }

  registerPlayerPayment(
    user: AuthUser,
    input: import("@/types/player-payment").RegisterPlayerPaymentInput,
  ) {
    return this.engine.registerPlayerPayment(user, input);
  }

  getPlayerAccountStatement(playerId: string) {
    return this.engine.getPlayerAccountStatement(playerId);
  }

  getMatchAttendanceData() {
    return this.engine.getMatchAttendanceData();
  }

  upsertMatchAttendance(
    input: import("@/types/match-attendance").UpsertMatchAttendanceInput,
  ) {
    return this.engine.upsertMatchAttendance(input);
  }

  getCoachRecordsData(period?: string) {
    return this.engine.getCoachRecordsData(period);
  }

  upsertCashFlowTransaction(
    input: import("@/types/dashboard").UpsertCashFlowTransactionInput,
  ) {
    return this.engine.upsertCashFlowTransaction(input);
  }

  deleteCashFlowTransaction(transactionId: string) {
    return this.engine.deleteCashFlowTransaction(transactionId);
  }

  getPlayersData() {
    return this.engine.getPlayersData();
  }

  upsertPlayer(input: import("@/types/players").UpsertPlayerInput) {
    return this.engine.upsertPlayer(input);
  }

  replacePlayers(players: import("@/types/players").UpsertPlayerInput[]) {
    return this.engine.replacePlayers(players);
  }

  deletePlayer(playerId: string) {
    return this.engine.deletePlayer(playerId);
  }

  getTeamsData() {
    return this.engine.getTeamsData();
  }

  upsertTeamProfile(input: import("@/types/teams").UpsertTeamProfileInput) {
    return this.engine.upsertTeamProfile(input);
  }

  getFeeCalculatorData(period?: string) {
    return this.engine.getFeeCalculatorData(period);
  }

  upsertFeeCalculatorCost(
    input: import("@/types/fee-calculator").UpsertFeeCalculatorCostInput,
  ) {
    return this.engine.upsertFeeCalculatorCost(input);
  }

  deleteFeeCalculatorCost(costId: string) {
    return this.engine.deleteFeeCalculatorCost(costId);
  }

  resetFeeCalculatorCosts() {
    return this.engine.resetFeeCalculatorCosts();
  }

  updateFeeCalculatorActual(
    input: import("@/types/fee-calculator").UpdateFeeCalculatorActualInput,
  ) {
    return this.engine.updateFeeCalculatorActual(input);
  }

  updateFeeCalculatorPlayerStatus(
    input: import("@/types/fee-calculator").UpdateFeeCalculatorPlayerStatusInput,
  ) {
    return this.engine.updateFeeCalculatorPlayerStatus(input);
  }

  updateFeeRefundPolicy(
    input: import("@/types/fee-calculator").UpdateFeeRefundPolicyInput,
  ) {
    return this.engine.updateFeeRefundPolicy(input);
  }

  getExportData(dataset: import("@/types/export").ExportDataset) {
    return this.engine.getExportData(dataset);
  }

  getPlayerProfile(playerId: string, year?: number) {
    return this.engine.getPlayerProfile(playerId, year);
  }

  updatePlayerFeeStatus(input: import("@/types/dashboard").UpdatePlayerFeeStatusInput) {
    return this.engine.updatePlayerFeeStatus(input);
  }

  getFixtureMatchScheduleOverrides() {
    return this.engine.getFixtureMatchScheduleOverrides();
  }

  updateFixtureMatchSchedule(
    input: import("@/types/fixture").UpdateFixtureMatchScheduleInput,
  ) {
    return this.engine.updateFixtureMatchSchedule(input);
  }

  getPlayerOfMatchData(voterUserId: string, voterPlayerId?: string) {
    return this.engine.getPlayerOfMatchData(voterUserId, voterPlayerId);
  }

  submitPlayerOfMatchVote(
    input: import("@/types/player-of-match").SubmitPlayerOfMatchVoteInput,
  ) {
    return this.engine.submitPlayerOfMatchVote(input);
  }

  updatePlayerOfMatchMatch(
    input: import("@/types/player-of-match").UpdatePlayerOfMatchMatchInput,
  ) {
    return this.engine.updatePlayerOfMatchMatch(input);
  }

  getEquipmentAssignments() {
    return this.engine.getEquipmentAssignments();
  }

  createEquipmentAssignment(
    input: import("@/types/equipment").CreateEquipmentAssignmentInput,
  ) {
    return this.engine.createEquipmentAssignment(input);
  }

  deleteEquipmentAssignment(assignmentId: string) {
    return this.engine.deleteEquipmentAssignment(assignmentId);
  }

  async getPremiumData(): Promise<PremiumData> {
    const [audit, logs, notifications, reminders, payments] = await Promise.all([
      this.records.list<AuditEvent>("audit"),
      this.records.list<AppLogEntry>("logs"),
      this.getNotifications({ fresh: true }),
      this.getReminderJobs(),
      financeDatabaseEnabled() ? new FinanceStore().list<PaymentRecord>("payments") : [],
    ]);
    const summary = {
      unreadNotifications: notifications.filter((item) => item.status === "unread")
        .length,
      queuedReminders: reminders.filter((item) => item.status === "queued").length,
      failedReminders: reminders.filter((item) => item.status === "failed").length,
      pendingPayments: payments.filter(
        (item) => item.status === "pending" || item.status === "created",
      ).length,
      approvedPayments: payments.filter(
        (item) => item.status === "approved" || item.status === "paid",
      ).length,
      auditEvents: audit.length,
      errorLogs: logs.filter((item) => item.level === "error").length,
    };
    return {
      summary,
      audit: audit.slice(-100).reverse(),
      logs: logs.slice(-100).reverse(),
      notifications: notifications.slice(-100).reverse(),
      reminders: reminders.slice(-100).reverse(),
      payments: payments.slice(-100).reverse(),
      source: {
        provider: "postgresql",
        status: "ready",
        message: "Datos operativos obtenidos desde PostgreSQL.",
        cachedAt: new Date().toISOString(),
        revalidateSeconds: 30,
      },
    };
  }

  getNotifications(_options?: { fresh?: boolean }) {
    return this.records.list<AppNotification>("notifications");
  }

  async recordAuditEvent(input: CreateAuditEventInput): Promise<void> {
    const event: AuditEvent = {
      ...input,
      id: `audit-${randomUUID()}`,
      timestamp: new Date().toISOString(),
      metadata: input.metadata ?? {},
    };
    await this.records.save("audit", event.id, event);
  }

  createNotification(input: CreateNotificationInput) {
    return this.createNotifications([input]);
  }

  async createNotifications(inputs: CreateNotificationInput[]): Promise<void> {
    const createdAt = new Date().toISOString();
    const notifications: AppNotification[] = inputs.map((input) => ({
      id: `notification-${randomUUID()}`,
      createdAt,
      title: input.title,
      message: input.message,
      type: input.type ?? "info",
      status: input.status ?? "unread",
      targetRole: input.targetRole ?? "all",
      targetUserId: input.targetUserId,
      targetPlayerId: input.targetPlayerId,
      referenceId: input.referenceId,
      url: input.url,
      deliveryAttempts: input.deliveryAttempts ?? 0,
      deliveryError: input.deliveryError,
      deliveryStatus: input.deliveryStatus ?? "created",
      matchId: input.matchId,
      matchLabel: input.matchLabel,
      notificationKind: input.notificationKind ?? "other",
      period: input.period,
      recipientName: input.recipientName,
      recipientPlayerId: input.recipientPlayerId,
      recipientUserId: input.recipientUserId,
    }));
    await this.records.saveMany("notifications", notifications);
  }

  async updateNotificationDeliveries(
    updates: NotificationDeliveryUpdate[],
  ): Promise<void> {
    const byReference = new Map(updates.map((update) => [update.referenceId, update]));
    const notifications = await this.getNotifications({ fresh: true });
    for (const notification of notifications) {
      const update = notification.referenceId
        ? byReference.get(notification.referenceId)
        : undefined;
      if (!update) continue;
      await this.records.save("notifications", notification.id, {
        ...notification,
        deliveryStatus: update.deliveryStatus,
        deliveryAttempts: update.deliveryAttempts,
        deliveryError: update.deliveryError,
      });
    }
  }

  markNotificationRead(notificationId: string) {
    return this.markNotificationsRead([notificationId]);
  }

  async markNotificationsRead(notificationIds: string[]): Promise<void> {
    const ids = new Set(notificationIds);
    if (!ids.size) return;
    const now = new Date().toISOString();
    const notifications = await this.getNotifications({ fresh: true });
    for (const item of notifications) {
      if (ids.has(item.id))
        await this.records.save("notifications", item.id, {
          ...item,
          status: "read",
          readAt: now,
        });
    }
  }

  getReminderJobs() {
    return this.records.list<ReminderJob>("reminders");
  }

  async createReminderJob(input: CreateReminderJobInput): Promise<void> {
    const job: ReminderJob = {
      ...input,
      id: `reminder-${randomUUID()}`,
      createdAt: new Date().toISOString(),
      status: input.status ?? "queued",
      sentAt: input.status === "sent" ? new Date().toISOString() : undefined,
    };
    await this.records.save("reminders", job.id, job);
  }

  async updateReminderJobStatus(input: UpdateReminderJobStatusInput): Promise<void> {
    const existing = await this.records.find<ReminderJob>("reminders", input.reminderId);
    if (!existing)
      throw new DataServiceError(
        "No se encontró el recordatorio.",
        "UNSUPPORTED_DATA_SOURCE",
      );
    await this.records.save("reminders", input.reminderId, {
      ...existing,
      status: input.status,
      sentAt:
        input.sentAt ??
        (input.status === "sent" ? new Date().toISOString() : existing.sentAt),
      error: input.error,
    });
  }

  upsertPaymentRecord(input: UpsertPaymentRecordInput) {
    return this.engine.upsertPaymentRecord(input);
  }

  async upsertPushSubscription(input: PushSubscriptionInput): Promise<void> {
    const existing = (
      await this.records.list<PushSubscriptionRecord>("push-subscriptions")
    ).find((item) => item.endpoint === input.endpoint);
    const now = new Date().toISOString();
    const record: PushSubscriptionRecord = {
      ...input,
      id: existing?.id ?? `push-${randomUUID()}`,
      active: true,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await this.records.save("push-subscriptions", record.id, record);
  }

  async deletePushSubscription(endpoint: string, userId?: string): Promise<void> {
    const subscriptions =
      await this.records.list<PushSubscriptionRecord>("push-subscriptions");
    const now = new Date().toISOString();
    for (const record of subscriptions) {
      if (record.endpoint !== endpoint || (userId && record.userId !== userId)) continue;
      await this.records.save("push-subscriptions", record.id, {
        ...record,
        active: false,
        updatedAt: now,
      });
    }
  }

  async getPushSubscriptions(): Promise<PushSubscriptionRecord[]> {
    return (await this.records.list<PushSubscriptionRecord>("push-subscriptions")).filter(
      (item) => item.active,
    );
  }

  async getPushSubscriptionsForUser(userId: string): Promise<PushSubscriptionRecord[]> {
    return (await this.getPushSubscriptions()).filter((item) => item.userId === userId);
  }

  async getPushSubscriptionsForPlayer(
    playerId: string,
  ): Promise<PushSubscriptionRecord[]> {
    return (await this.getPushSubscriptions()).filter(
      (item) => item.playerId === playerId,
    );
  }
}
