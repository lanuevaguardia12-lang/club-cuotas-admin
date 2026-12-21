import { buildCashFlowFromSnapshot } from "@/services/database/cash-flow/from-snapshot";
import { resolveExpenseParties } from "@/services/database/cash-flow/player-expense-parties";
import { reconcileCostBenefits } from "@/services/database/cash-flow/reconcile-benefits";
import {
  saveTransaction,
  deactivateTransaction,
} from "@/services/database/cash-flow/mutations";
import { buildFeePeriods } from "@/services/database/fee-calculator/build-periods";
import { logServerError } from "@/lib/log-server-error";
import { getPlayerSportsProfile } from "@/services/database/player-of-match/get-sports-profile";
import { getPlayerOfMatchData } from "@/services/database/player-of-match/get-voting-data";
import { submitPlayerOfMatchVote } from "@/services/database/player-of-match/submit-vote";
import { updatePlayerOfMatchMatch } from "@/services/database/player-of-match/update-friendly";
import { getTeamsData } from "@/services/database/teams/get-teams-data";
import { upsertTeamProfile } from "@/services/database/teams/upsert-team-profile";
import { getMatchAttendanceData } from "@/services/database/matches/get-match-attendance-data";
import { upsertMatchAttendance } from "@/services/database/matches/upsert-match-attendance";
import { getPlayersData } from "@/services/database/players/get-players-data";
import { upsertPlayer } from "@/services/database/players/upsert-player";
import { replacePlayers } from "@/services/database/players/replace-players";
import { deletePlayer } from "@/services/database/players/delete-player";
import { buildPlayerDirectoryRows } from "@/services/database/players/player-rows";
import { getProfileCacheIdentity } from "@/services/database/profile-cache-identity";
import { getCachedAccountProfile } from "@/services/database/get-cached-account-profile";
import { loadAccountProfile } from "@/services/database/load-account-profile";
import "server-only";
import { buildYearPeriods } from "@/lib/fee-calculator/build-year-periods";

import { getDefaultRefundPolicy } from "@/lib/fee-calculator/get-default-refund-policy";

import type {
  PlayerPaymentData,
  PlayerAccountStatement,
  PaymentReceiptRecord,
  RegisterPlayerPaymentInput,
} from "@/types/player-payment";
import { MatchesStore } from "@/services/database/matches-store";
import { PlayerExpenseStore } from "@/services/database/player-expense-store";
import type { UpsertMatchAttendanceInput } from "@/types/match-attendance";
import {
  FinanceStore,
  financeTransaction,
  inFinanceTransaction,
} from "@/services/database/finance-store";
import { DirectoryStore } from "@/services/database/directory-store";
import {
  buildFundraisingLedger,
  planFundraisingBenefit,
  ALL_FUNDRAISING_SOURCES,
  buildFundraisingAccount,
} from "@/lib/fundraising";
import type {
  ApplyFundraisingBenefitInput,
  FundraisingBenefitApplication,
} from "@/types/fundraising";
import { unstable_cache } from "next/cache";

import { DataServiceError } from "@/services/data-service-error";
import { AppRecordStore } from "@/services/database/app-record-store";

import type {
  AccountAuthOverride,
  AccountUser,
  CreateAccountUserInput,
  CreateFanAccountInput,
  UpdateAccountPasswordInput,
  UpdateAccountProfileInput,
} from "@/types/account";
import type { AuthUser } from "@/types/auth";
import type { CoachRecordsData } from "@/types/coach-records";
import type {
  CashFlowData,
  DashboardData,
  PlayerMonthMatchSummary,
  UpsertCashFlowTransactionInput,
  UpdatePlayerFeeStatusInput,
} from "@/types/dashboard";

import type { ExportData, ExportDataset } from "@/types/export";
import type {
  FeeCalculatorActual,
  FeeCalculatorCost,
  FeeCalculatorData,
  FeePlayerCalculation,
  FeeRefundPolicyRule,
  UpdateFeeCalculatorActualInput,
  UpdateFeeCalculatorPlayerStatusInput,
  UpdateFeeRefundPolicyInput,
  UpsertFeeCalculatorCostInput,
} from "@/types/fee-calculator";
import type {
  FixtureMatchScheduleOverride,
  UpdateFixtureMatchScheduleInput,
} from "@/types/fixture";
import type {
  CreateEquipmentAssignmentInput,
  EquipmentAssignment,
} from "@/types/equipment";
import type { UpsertPaymentRecordInput } from "@/types/premium";
import type {
  SubmitPlayerOfMatchVoteInput,
  UpdatePlayerOfMatchMatchInput,
} from "@/types/player-of-match";
import type { UpsertPlayerInput } from "@/types/players";
import type { UpsertTeamProfileInput } from "@/types/teams";
import type {
  CreatePlayerQuotaExpenseInput,
  PlayerQuotaExpense,
} from "@/types/player-expenses";
import type {
  FeeRecord,
  FeeCalculatorRows,
} from "@/services/database/records/fees/types";
import type { CashFlowTransactionRecord } from "@/types/dashboard";
import {
  type AccountProfileRecord,
  buildAccountProfileFromInput,
} from "@/services/database/records/accounts/profile";
import type { FeeCalculatorPlayerStatusRecord } from "@/types/fee-calculator";
import {
  type DashboardRecords,
  buildDashboardData,
} from "@/services/database/records/dashboard/build-dashboard";
import {
  DEFAULT_CACHE_TTL_SECONDS,
  DEFAULT_PAYMENT_CACHE_TTL_SECONDS,
  invalidateDashboardCache,
  invalidateAccountCache,
  invalidatePremiumCache,
  invalidateFeeCalculatorCache,
  invalidateCashFlowCache,
  invalidatePlayerOfMatchCache,
  invalidateFixtureCache,
} from "@/services/database/records/shared/cache";
import {
  HISTORICAL_EXPENSES_TITLE,
  mapClubExpenseRowsToPlayerCredits,
} from "@/services/database/records/fees/expense-credits";
import {
  feeCalculatorCostHeaders,
  mapRowsToFeeCalculatorCosts,
  buildFeeCalculatorCostWritableRow,
} from "@/services/database/records/fees/cost-rows";
import {
  feeCalculatorActualHeaders,
  mapRowsToFeeCalculatorActuals,
  normalizeFeeCalculatorActualInput,
  buildFeeCalculatorActualWritableRow,
} from "@/services/database/records/fees/actuals";
import {
  feeCalculatorPlayerStatusHeaders,
  normalizeFeeCalculatorPlayerStatusInput,
  buildFeeCalculatorPlayerStatusWritableRow,
} from "@/services/database/records/fees/player-status";
import {
  feeRefundPolicyHeaders,
  normalizeFeeRefundPolicyInput,
} from "@/services/database/records/fees/refund-policy";
import {
  mapRowsToPlayers,
  mapRowsToPlayerDirectoryItems,
} from "@/services/database/players/parse-player-rows";
import { mapRowsToMatches } from "@/services/database/records/matches/parse-rows";
import {
  getFixtureOverrideArrayInput,
  getFixtureOverrideScoreInput,
} from "@/services/database/records/matches/schedule";
import { buildFeeCalculatorData } from "@/services/database/fee-calculator/build-calculator-data";
import { buildCoachRecordsData } from "@/services/database/records/coach/report";
import { buildPlayersExport } from "@/services/database/records/exports/players";
import { buildFeesExport } from "@/services/database/records/exports/fees";
import { buildIncomeExport } from "@/services/database/records/exports/income";
import { buildCashFlowExport } from "@/services/database/records/exports/cash-flow";
import { buildFallbackCashFlowData } from "@/services/database/cash-flow/fallback";
import { buildFallbackDashboardData } from "@/services/database/records/dashboard/fallback";
import {
  buildPlayerFromFees,
  buildPlayerProfile,
} from "@/services/database/records/players/profile";
import {
  playerMatchesLookup,
  buildPlayerLookupKeys,
  lookupSetsIntersect,
} from "@/services/database/players/identity";
import {
  buildPlayerMonthMatchSummary,
  feePlayerCalculationMatchesLookup,
  feePlayerMatchSummaryMatchesLookup,
} from "@/services/database/records/players/month-matches";
import { normalizeFeeCalculatorCostInput } from "@/services/database/records/fees/cost-input";
import { isCostActiveForPeriod } from "@/services/database/fee-calculator/cost-share";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";
import { normalizeDatabaseError } from "@/services/database/records/shared/database-error";
import { assertValidPeriod } from "@/services/database/records/shared/periods";
import { createId } from "@/services/database/records/shared/id";
import {
  matchStorageHeaders,
  buildMatchStorageRow,
} from "@/services/database/matches/match-rows";
import { readFinanceCalculationInputs } from "@/services/database/player-payment/read-finance-inputs";
import { buildPaymentQuote } from "@/services/database/player-payment/build-payment-quote";
import { buildAccountStatement } from "@/services/database/player-payment/build-account-statement";
import { runPaymentMutation } from "@/services/database/player-payment/payment-transaction";
import { registerPayment } from "@/services/database/player-payment/register-payment";
import { saveFeeStatus } from "@/services/database/player-payment/save-fee-status";
import { saveProviderPayment } from "@/services/database/player-payment/save-provider-payment";

export class ClubOperations {
  /** Read a user's account profile with the directory and match data sources. */
  getAccountProfile(user: AuthUser) {
    return getCachedAccountProfile(user, (accountUser) =>
      loadAccountProfile(accountUser, {
        findAccount: this.findAccountProfile.bind(this),
        findPlayer: this.findPlayerRecordForUser.bind(this),
        getPlayerSportsProfile: this.getPlayerSportsProfile.bind(this),
      }),
    );
  }

  async updateAccountProfile(input: UpdateAccountProfileInput): Promise<void> {
    const existing = await this.findAccountProfile(input.userId, input.username);

    await this.upsertAccountProfile({
      ...buildAccountProfileFromInput(input, existing),
      passwordHash: existing?.passwordHash ?? "",
      passwordUpdatedAt: existing?.passwordUpdatedAt ?? "",
    });

    if (input.role === "player") {
      const existingPlayer = await this.findPlayerDirectoryItemForUser({
        id: input.userId,
        name: input.name,
        playerId: input.playerId ?? input.userId,
        role: input.role,
        username: input.username,
      }).catch(() => null);

      if (existingPlayer) {
        await this.upsertPlayer({
          id: existingPlayer.id,
          birthDate: input.birthDate,
          category: existingPlayer.category,
          dni: input.dni,
          email: input.email,
          preferredFoot: input.preferredFoot,
          jerseyNumber: input.jerseyNumber,
          name: input.name,
          notes: existingPlayer.notes,
          phone: input.phone,
          position: input.position,
          profilePhotoDataUrl: input.profilePhotoDataUrl,
          secondPosition: input.secondPosition,
          status: existingPlayer.status,
        });
      }
    }
    invalidateAccountCache();
  }

  async updateAccountPassword(input: UpdateAccountPasswordInput): Promise<void> {
    const existing = await this.findAccountProfile(input.userId, input.username);
    const now = new Date().toISOString();

    await this.upsertAccountProfile({
      userId: input.userId,
      username: input.username,
      role: existing?.role ?? input.role,
      playerId: existing?.playerId,
      name: existing?.name || input.name,
      birthDate: existing?.birthDate ?? "",
      email: existing?.email ?? "",
      phone: existing?.phone ?? "",
      profilePhotoDataUrl: existing?.profilePhotoDataUrl ?? "",
      passwordHash: input.passwordHash,
      passwordUpdatedAt: now,
      updatedAt: existing?.updatedAt || now,
    });
    invalidateAccountCache();
  }

  async createAccountUser(input: CreateAccountUserInput): Promise<void> {
    const existing = await this.findAccountProfile(input.userId, input.username).catch(
      () => null,
    );

    if (existing) {
      throw new DataServiceError(
        "Ya existe una cuenta con ese usuario.",
        "DATABASE_ERROR",
      );
    }

    const now = new Date().toISOString();

    await this.upsertAccountProfile(
      {
        userId: input.userId,
        username: input.username,
        role: input.role,
        playerId: input.playerId,
        name: input.name,
        birthDate: input.birthDate ?? "",
        email: input.email ?? "",
        phone: input.phone ?? "",
        profilePhotoDataUrl: "",
        passwordHash: input.passwordHash,
        passwordUpdatedAt: now,
        updatedAt: now,
      },
      true,
    );
    invalidateAccountCache();
  }

  async createFanAccount(input: CreateFanAccountInput): Promise<void> {
    const existing = await this.findAccountProfile(input.userId, input.username).catch(
      () => null,
    );

    if (existing) {
      throw new DataServiceError(
        "Ya existe una cuenta con ese usuario.",
        "DATABASE_ERROR",
      );
    }

    const now = new Date().toISOString();

    await this.upsertAccountProfile(
      {
        userId: input.userId,
        username: input.username,
        role: "fan",
        name: input.name,
        birthDate: input.birthDate,
        email: "",
        phone: "",
        profilePhotoDataUrl: "",
        passwordHash: input.passwordHash,
        passwordUpdatedAt: now,
        updatedAt: now,
      },
      true,
    );
    invalidateAccountCache();
  }

  async getAccountUsers(): Promise<AccountUser[]> {
    const profiles = await this.readAccountProfiles();

    return profiles.map((profile) => ({
      userId: profile.userId,
      username: profile.username,
      role: profile.role,
      playerId: profile.playerId,
      name: profile.name,
      birthDate: profile.birthDate,
      email: profile.email,
      phone: profile.phone,
      profilePhotoDataUrl: profile.profilePhotoDataUrl,
      memberNumber: profile.memberNumber,
      hasPassword: Boolean(profile.passwordHash),
      passwordUpdatedAt: profile.passwordUpdatedAt,
      updatedAt: profile.updatedAt,
      source: "database",
    }));
  }

  async getAccountAuthOverride(
    userId: string,
    username: string,
  ): Promise<AccountAuthOverride | null> {
    const account = await this.findAccountProfile(userId, username);

    if (!account) {
      return null;
    }

    return {
      userId: account.userId,
      username: account.username,
      name: account.name || undefined,
      role: account.role,
      playerId: account.playerId,
      passwordHash: account.passwordHash || undefined,
    };
  }

  async getAccountAuthByUsername(username: string): Promise<AccountAuthOverride | null> {
    const normalizedUsername = username.trim().toLowerCase();
    const profiles = await this.readAccountProfiles();
    const account = profiles.find(
      (profile) => profile.username.toLowerCase() === normalizedUsername,
    );

    if (!account) {
      return null;
    }

    return {
      userId: account.userId,
      username: account.username,
      name: account.name || undefined,
      role: account.role,
      playerId: account.playerId,
      passwordHash: account.passwordHash || undefined,
    };
  }

  async getDashboardData(period = getCurrentPeriod()): Promise<DashboardData> {
    return (await this.getDashboardDataForPeriods([period]))[0];
  }

  async getDashboardDataForPeriods(periods: string[]): Promise<DashboardData[]> {
    const cachedAt = new Date().toISOString();
    const uniquePeriods = Array.from(new Set(periods));
    if (!uniquePeriods.length) return [];

    try {
      uniquePeriods.forEach(assertValidPeriod);
      const [{ players, fees, message }, calculatorData] = await Promise.all([
        this.readDashboardRecords(),
        this.buildFeeCalculatorDataForPeriods(uniquePeriods, cachedAt),
      ]);
      return calculatorData.map((feeCalculatorData) =>
        buildDashboardData({
          period: feeCalculatorData.period,
          players,
          fees,
          feeCalculations:
            feeCalculatorData.source.status === "error"
              ? []
              : feeCalculatorData.playerCalculations,
          status: players.length === 0 && fees.length === 0 ? "empty" : "ready",
          message:
            players.length === 0 && fees.length === 0
              ? "PostgreSQL conectado, sin jugadores ni cuotas cargadas."
              : message,
          cachedAt,
          revalidateSeconds: DEFAULT_PAYMENT_CACHE_TTL_SECONDS,
        }),
      );
    } catch (error) {
      const serviceError = normalizeDatabaseError(error);

      return uniquePeriods.map((period) =>
        buildFallbackDashboardData({
          period,
          status: "error",
          message: serviceError.message,
          cachedAt,
          revalidateSeconds: DEFAULT_PAYMENT_CACHE_TTL_SECONDS,
        }),
      );
    }
  }

  async getCashFlowData(period = getCurrentPeriod()): Promise<CashFlowData> {
    const cachedAt = new Date().toISOString();

    try {
      assertValidPeriod(period);
      return buildCashFlowFromSnapshot(
        period,
        await readFinanceCalculationInputs(),
        cachedAt,
      );
    } catch (error) {
      logServerError("cash-flow.read_failed", error);
      return buildFallbackCashFlowData({
        period,
        status: "error",
        message:
          "No pudimos calcular el Cashflow con los datos actuales. Actualizá la página para volver a intentarlo.",
        cachedAt,
        revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
      });
    }
  }

  async createPlayerQuotaExpense(
    input: CreatePlayerQuotaExpenseInput,
    actor: { id: string; name: string },
  ): Promise<PlayerQuotaExpense> {
    const { player, rival } = await resolveExpenseParties(input, "create");
    const expense = await new PlayerExpenseStore().create(input, player, rival, actor);
    invalidateFeeCalculatorCache();
    invalidateDashboardCache();
    invalidateCashFlowCache();
    return expense;
  }

  async getPlayerQuotaExpenses(): Promise<PlayerQuotaExpense[]> {
    return (await new PlayerExpenseStore().list()).sort((left, right) =>
      right.date.localeCompare(left.date),
    );
  }

  async updatePlayerQuotaExpense(
    id: string,
    input: CreatePlayerQuotaExpenseInput,
    actor: { id: string; name: string },
  ): Promise<PlayerQuotaExpense> {
    const { player, rival } = await resolveExpenseParties(input, "update");
    const expense = await new PlayerExpenseStore().update(
      id,
      input,
      player,
      rival,
      actor,
    );
    invalidateFeeCalculatorCache();
    invalidateDashboardCache();
    invalidateCashFlowCache();
    return expense;
  }

  async deletePlayerQuotaExpense(id: string): Promise<void> {
    await new PlayerExpenseStore().delete(id);
    invalidateFeeCalculatorCache();
    invalidateDashboardCache();
    invalidateCashFlowCache();
  }

  private async readFundraisingBenefits() {
    return new FinanceStore().list<FundraisingBenefitApplication>("benefits");
  }
  private async readFundraisingLedger() {
    const [transactions, applications] = await Promise.all([
      this.readCashFlowTransactions(),
      this.readFundraisingBenefits(),
    ]);
    return buildFundraisingLedger(transactions, applications);
  }
  async applyFundraisingBenefit(input: ApplyFundraisingBenefitInput): Promise<void> {
    if (!inFinanceTransaction()) {
      await financeTransaction(() => this.applyFundraisingBenefit(input));
      invalidateFeeCalculatorCache();
      invalidateDashboardCache();
      invalidateCashFlowCache();
      invalidatePremiumCache();
      return;
    }

    assertValidPeriod(input.period);
    if (!Number.isFinite(input.percent) || input.percent <= 0 || input.percent > 100) {
      throw new Error("El porcentaje debe ser mayor a 0 y hasta 100.");
    }
    const ledger = await this.readFundraisingLedger();
    if (
      input.playerIds &&
      (!input.playerIds.length ||
        new Set(input.playerIds).size !== input.playerIds.length)
    ) {
      throw new Error("Seleccioná al menos un jugador, sin repetirlo.");
    }
    if (
      input.fundraisingId !== ALL_FUNDRAISING_SOURCES &&
      !ledger.sources.some(
        (item) => item.id === input.fundraisingId && item.period <= input.period,
      )
    ) {
      throw new Error("Elegí una recaudación disponible para este mes.");
    }
    const [calculator] = await this.buildFeeCalculatorDataForPeriods(
      [input.period],
      undefined,
      ledger,
    );
    if (calculator.summary.quotaStatus !== "defined")
      throw new Error("Definí la cuota del mes antes de aplicar el beneficio.");
    if (
      input.costId &&
      !calculator.costs.some(
        (cost) =>
          cost.id === input.costId &&
          cost.type === "custom" &&
          isCostActiveForPeriod(cost, input.period),
      )
    ) {
      throw new Error("Elegí un gasto adicional variable de este mes.");
    }
    const { applications } = planFundraisingBenefit(calculator, input);
    if (!applications.length)
      throw new Error(
        "La selección ya tiene el beneficio aplicado o no tiene saldo ni importe del gasto a descontar.",
      );
    await this.appendFundraisingEvents(
      applications.map((application) => ({
        ...application,
        id: createId("benefit"),
        createdAt: new Date().toISOString(),
      })),
    );
    invalidateFeeCalculatorCache();
    invalidateDashboardCache();
    invalidateCashFlowCache();
  }

  private async appendFundraisingEvents(events: FundraisingBenefitApplication[]) {
    for (const event of events) await new FinanceStore().save("benefits", event);
    return;
  }

  async deleteFundraisingBenefit(applicationId: string): Promise<void> {
    if (!inFinanceTransaction()) {
      await financeTransaction(() => this.deleteFundraisingBenefit(applicationId));
      invalidateFeeCalculatorCache();
      invalidateDashboardCache();
      invalidateCashFlowCache();
      invalidatePremiumCache();
      return;
    }

    const ledger = await this.readFundraisingLedger();
    const original = ledger.applications.find(
      (application) => application.id === applicationId,
    );
    if (!original) return;
    await this.appendFundraisingEvents([
      {
        ...original,
        id: createId("benefit-reversal"),
        reversalOf: original.id,
        createdAt: new Date().toISOString(),
      },
    ]);
    invalidateFeeCalculatorCache();
    invalidateDashboardCache();
    invalidateCashFlowCache();
  }

  private async updateCostAndBenefits(cost: FeeCalculatorCost) {
    const ledger = await this.readFundraisingLedger();
    const linked = ledger.applications.filter(
      (application) => application.costId === cost.id,
    );
    if (!linked.length) return false;
    const players = mapRowsToPlayers(await this.readPlayerDirectoryRows());
    const events = reconcileCostBenefits(cost, players, linked);
    await new FinanceStore().save("costs", cost);
    await this.appendFundraisingEvents(events);
    return true;
  }

  async upsertCashFlowTransaction(input: UpsertCashFlowTransactionInput): Promise<void> {
    if (!inFinanceTransaction()) {
      await financeTransaction(() => this.upsertCashFlowTransaction(input));
      invalidateFeeCalculatorCache();
      invalidateDashboardCache();
      invalidateCashFlowCache();
      invalidatePremiumCache();
      return;
    }

    await saveTransaction(
      input,
      () => this.readFundraisingBenefits(),
      () => this.readPlayerDirectoryRows(),
    );
  }
  async deleteCashFlowTransaction(transactionId: string): Promise<void> {
    if (!inFinanceTransaction()) {
      await financeTransaction(() => this.deleteCashFlowTransaction(transactionId));
      invalidateFeeCalculatorCache();
      invalidateDashboardCache();
      invalidateCashFlowCache();
      invalidatePremiumCache();
      return;
    }

    await deactivateTransaction(transactionId, () => this.readFundraisingBenefits());
  }

  getPlayersData() {
    return getPlayersData(() => this.readPlayerDirectoryRows());
  }

  upsertPlayer(input: UpsertPlayerInput) {
    return upsertPlayer(input);
  }

  replacePlayers(players: UpsertPlayerInput[]) {
    return replacePlayers(players);
  }

  deletePlayer(playerId: string) {
    return deletePlayer(playerId);
  }

  getTeamsData() {
    return getTeamsData();
  }

  upsertTeamProfile(input: UpsertTeamProfileInput) {
    return upsertTeamProfile(input);
  }

  async getFeeCalculatorData(period = getCurrentPeriod()): Promise<FeeCalculatorData> {
    const cachedAt = new Date().toISOString();

    try {
      assertValidPeriod(period);
      const [data] = await this.buildFeeCalculatorDataForPeriods([period], cachedAt);

      return data;
    } catch (error) {
      logServerError("fee.calculation_failed", error);
      const serviceError = normalizeDatabaseError(error);

      return buildFeeCalculatorData({
        period,
        players: [],
        costs: [],
        actuals: [],
        playerStatuses: [],
        refundPolicy: getDefaultRefundPolicy(),
        matches: [],
        expenseCredits: [],
        status: "error",
        message: serviceError.message,
        cachedAt,
        revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
      });
    }
  }

  async getPlayerPaymentData(user: AuthUser): Promise<PlayerPaymentData> {
    if (user.role !== "player")
      throw new Error("Esta pantalla es exclusiva para jugadores.");

    return buildPaymentQuote(user, await readFinanceCalculationInputs(user));
  }
  async getPlayerAccountStatement(playerId: string): Promise<PlayerAccountStatement> {
    return buildAccountStatement(playerId, await readFinanceCalculationInputs());
  }
  async registerPlayerPayment(
    user: AuthUser,
    input: RegisterPlayerPaymentInput,
  ): Promise<PaymentReceiptRecord> {
    return registerPayment(user, input, () => this.getPlayerPaymentData(user));
  }
  getMatchAttendanceData() {
    return getMatchAttendanceData(() => this.getPlayersData());
  }

  upsertMatchAttendance(input: UpsertMatchAttendanceInput) {
    return upsertMatchAttendance(input, () => this.getPlayersData());
  }

  async getCoachRecordsData(period = getCurrentPeriod()): Promise<CoachRecordsData> {
    const cachedAt = new Date().toISOString();

    try {
      assertValidPeriod(period);

      const [{ costsRows, actualsRows, matchRows }, playersRows] = await Promise.all([
        this.readFeeCalculatorRows(),
        this.readPlayerDirectoryRows().catch(() => []),
      ]);
      const players = mapRowsToPlayers(playersRows);
      const costs = mapRowsToFeeCalculatorCosts(costsRows);
      const actuals = mapRowsToFeeCalculatorActuals(actualsRows);
      const matches = mapRowsToMatches(matchRows, players);

      return buildCoachRecordsData({
        period,
        costs,
        actuals,
        matches,
        status: "ready",
        message: "Registros DT obtenidos desde Supabase.",
        cachedAt,
        revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
      });
    } catch (error) {
      const serviceError = normalizeDatabaseError(error);

      return buildCoachRecordsData({
        period,
        costs: [],
        actuals: [],
        matches: [],
        status: "error",
        message: serviceError.message,
        cachedAt,
        revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
      });
    }
  }

  private async buildFeeCalculatorDataForPeriods(
    periods: string[],
    cachedAt = new Date().toISOString(),
    providedLedger?: ReturnType<typeof buildFundraisingLedger>,
  ) {
    const [financialRows, playersRows, ledger] = await Promise.all([
      this.readFeeCalculatorRows(),
      this.readPlayerDirectoryRows(),
      providedLedger ? Promise.resolve(providedLedger) : this.readFundraisingLedger(),
    ]);
    return buildFeePeriods(periods, cachedAt, { financialRows, playersRows, ledger });
  }
  private async assertNoCostBenefitsBeforeReset() {
    if ((await this.readFundraisingLedger()).applications.some((item) => item.costId)) {
      throw new Error(
        "Hay costos con beneficios aplicados. Eliminá sus beneficios o borrá esos costos individualmente antes de limpiar el calculador.",
      );
    }
  }

  async upsertFeeCalculatorCost(input: UpsertFeeCalculatorCostInput): Promise<void> {
    if (!inFinanceTransaction()) {
      await financeTransaction(() => this.upsertFeeCalculatorCost(input));
      invalidateFeeCalculatorCache();
      invalidateDashboardCache();
      invalidateCashFlowCache();
      invalidatePremiumCache();
      return;
    }

    const cost = normalizeFeeCalculatorCostInput(input);

    const now = new Date().toISOString();

    const existing = (await new FinanceStore().list<FeeCalculatorCost>("costs")).find(
      (item) => item.id === cost.id,
    );
    const next = {
      ...cost,
      id: cost.id || createId("cost"),
      active: existing?.active ?? true,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    if (!(await this.updateCostAndBenefits(next)))
      await new FinanceStore().save("costs", next);
    return;
  }

  async deleteFeeCalculatorCost(costId: string): Promise<void> {
    if (!inFinanceTransaction()) {
      await financeTransaction(() => this.deleteFeeCalculatorCost(costId));
      invalidateFeeCalculatorCache();
      invalidateDashboardCache();
      invalidateCashFlowCache();
      invalidatePremiumCache();
      return;
    }

    const store = new FinanceStore();
    const existing = (await store.list<FeeCalculatorCost>("costs")).find(
      (item) => item.id === costId,
    );
    if (!existing) return;
    const next = { ...existing, active: false, updatedAt: new Date().toISOString() };
    if (!(await this.updateCostAndBenefits(next))) await store.save("costs", next);
  }
  async resetFeeCalculatorCosts(): Promise<void> {
    if (!inFinanceTransaction()) {
      await financeTransaction(() => this.resetFeeCalculatorCosts());
      invalidateFeeCalculatorCache();
      invalidateDashboardCache();
      invalidateCashFlowCache();
      invalidatePremiumCache();
      return;
    }

    await this.assertNoCostBenefitsBeforeReset();

    await new FinanceStore().replace("costs", []);
    await new FinanceStore().replace("actuals", []);
    return;
  }

  async updateFeeCalculatorActual(input: UpdateFeeCalculatorActualInput): Promise<void> {
    if (!inFinanceTransaction()) {
      await financeTransaction(() => this.updateFeeCalculatorActual(input));
      invalidateFeeCalculatorCache();
      invalidateDashboardCache();
      invalidateCashFlowCache();
      invalidatePremiumCache();
      return;
    }

    assertValidPeriod(input.period);

    const actual = normalizeFeeCalculatorActualInput(input);

    const now = new Date().toISOString();

    const existing = (await new FinanceStore().list<FeeCalculatorActual>("actuals")).find(
      (item) => item.costId === actual.costId && item.period === actual.period,
    );
    await new FinanceStore().save("actuals", {
      ...actual,
      id: existing?.id || createId("actual"),
      updatedAt: now,
    });
    return;
  }

  async updateFeeCalculatorPlayerStatus(
    input: UpdateFeeCalculatorPlayerStatusInput,
  ): Promise<void> {
    if (!inFinanceTransaction()) {
      await financeTransaction(() => this.updateFeeCalculatorPlayerStatus(input));
      invalidateFeeCalculatorCache();
      invalidateDashboardCache();
      invalidateCashFlowCache();
      invalidatePremiumCache();
      return;
    }

    assertValidPeriod(input.period);

    const playerStatus = normalizeFeeCalculatorPlayerStatusInput(input);

    const now = new Date().toISOString();

    const existing = (
      await new FinanceStore().list<FeeCalculatorPlayerStatusRecord>("player_statuses")
    ).find(
      (item) =>
        item.playerId === playerStatus.playerId && item.period === playerStatus.period,
    );
    await new FinanceStore().save("player_statuses", {
      ...playerStatus,
      id: existing?.id || createId("player-status"),
      updatedAt: now,
    });
    return;
  }

  async updateFeeRefundPolicy(input: UpdateFeeRefundPolicyInput): Promise<void> {
    if (!inFinanceTransaction()) {
      await financeTransaction(() => this.updateFeeRefundPolicy(input));
      invalidateFeeCalculatorCache();
      invalidateDashboardCache();
      invalidateCashFlowCache();
      invalidatePremiumCache();
      return;
    }

    const rules = normalizeFeeRefundPolicyInput(input);

    await new FinanceStore().replace(
      "refund_policy",
      rules.map((rule, index) => ({ ...rule, id: `rule-${index}` })),
    );
    return;
  }

  async getExportData(dataset: ExportDataset): Promise<ExportData> {
    if (dataset === "cash-flow") {
      return buildCashFlowExport(await this.readCashFlowTransactions());
    }

    const { players, fees } = await this.readDashboardRecords();

    if (dataset === "players") {
      return buildPlayersExport(players);
    }

    if (dataset === "fees") {
      return buildFeesExport(players, fees);
    }

    return buildIncomeExport(players, fees);
  }

  async getPlayerProfile(playerId: string, year = new Date().getFullYear()) {
    try {
      // Cache the common season data once, rather than recalculating all twelve
      // months for each player. Only the requested profile leaves this service.
      const profiles = await unstable_cache(
        async () => {
          const [records, feeCalculatorData] = await Promise.all([
            this.readDashboardRecords(),
            this.buildFeeCalculatorDataForPeriods(buildYearPeriods(year)),
          ]);
          const players = new Map(records.players.map((player) => [player.id, player]));
          for (const fee of records.fees) {
            if (!players.has(fee.playerId)) {
              const player = buildPlayerFromFees(fee.playerId, records.fees);
              if (player) players.set(player.id, player);
            }
          }
          // Store only finished profiles and lookup keys. Photos and repeated
          // calculator inputs do not belong in the shared financial snapshot.
          return [...players.values()].map((player) => ({
            lookupKeys: [
              ...buildPlayerLookupKeys(
                player.id,
                player.name,
                player.email,
                player.phone,
              ),
            ],
            profile: this.buildPlayerProfileFromSeason(
              player.id,
              year,
              records,
              feeCalculatorData,
            ),
          }));
        },
        [
          "club-player-season-v6",
          ...getProfileCacheIdentity(),
          String(year),
          getCurrentPeriod(),
        ],
        {
          revalidate: false,
          tags: [
            "club:player-profile",
            "club:dashboard",
            "club:players",
            "club:fee-calculator",
          ],
        },
      )();

      const lookupKeys = buildPlayerLookupKeys(playerId);
      return (
        profiles.find((item) => item.lookupKeys.some((key) => lookupKeys.has(key)))
          ?.profile ?? null
      );
    } catch {
      return null;
    }
  }

  private buildPlayerProfileFromSeason(
    playerId: string,
    year: number,
    { players, fees }: DashboardRecords,
    feeCalculatorData: FeeCalculatorData[],
  ) {
    const lookupKeys = buildPlayerLookupKeys(playerId);
    const player =
      players.find((candidate) => playerMatchesLookup(candidate, lookupKeys)) ??
      buildPlayerFromFees(playerId, fees, lookupKeys);

    if (!player) {
      return null;
    }

    const playerProfileLookupKeys = buildPlayerLookupKeys(player.id, player.name);
    const playerCalculations: FeePlayerCalculation[] = [];
    const matchSummaries = new Map<string, PlayerMonthMatchSummary>();
    const quotaDefinitions = new Map<
      string,
      { status: "defined" | "undefined"; reason: string }
    >();

    for (const periodData of feeCalculatorData) {
      quotaDefinitions.set(periodData.period, {
        status: periodData.summary.quotaStatus,
        reason: periodData.summary.quotaStatusReasons.join(" "),
      });

      const calculation = periodData.playerCalculations.find((candidate) =>
        feePlayerCalculationMatchesLookup(candidate, playerProfileLookupKeys),
      );

      if (!calculation) {
        continue;
      }

      const matchSummary = periodData.matchSummaries.find((candidate) =>
        feePlayerMatchSummaryMatchesLookup(candidate, playerProfileLookupKeys),
      );

      playerCalculations.push(calculation);
      matchSummaries.set(
        periodData.period,
        buildPlayerMonthMatchSummary(
          periodData.previousPeriod,
          calculation,
          matchSummary,
        ),
      );
    }

    const profile = buildPlayerProfile(
      player,
      fees,
      year,
      playerCalculations,
      matchSummaries,
      quotaDefinitions,
    );
    profile.fundraisingAccount = buildFundraisingAccount(player.id, {
      sources: feeCalculatorData[0]?.fundraisingSources ?? [],
      applications: feeCalculatorData[0]?.benefitApplications ?? [],
      events: feeCalculatorData[0]?.benefitEvents,
    });
    return profile;
  }

  async updatePlayerFeeStatus(input: UpdatePlayerFeeStatusInput) {
    return runPaymentMutation(() =>
      saveFeeStatus(input, () => this.readPlayerDirectoryRows()),
    );
  }

  async getFixtureMatchScheduleOverrides(): Promise<FixtureMatchScheduleOverride[]> {
    return new AppRecordStore().list<FixtureMatchScheduleOverride>("fixture-overrides");
  }

  async updateFixtureMatchSchedule(input: UpdateFixtureMatchScheduleInput) {
    const existing = (await this.getFixtureMatchScheduleOverrides()).find(
      (item) => item.matchId === input.matchId,
    );
    const override: FixtureMatchScheduleOverride = {
      convokedPlayerNames: getFixtureOverrideArrayInput(
        input,
        "convokedPlayerNames",
        existing?.convokedPlayerNames,
      ),
      dateTime: input.dateTime,
      goalScorers: getFixtureOverrideArrayInput(
        input,
        "goalScorers",
        existing?.goalScorers,
      ),
      localScore: getFixtureOverrideScoreInput(input, "localScore", existing),
      localPenaltyScore: getFixtureOverrideScoreInput(
        input,
        "localPenaltyScore",
        existing,
      ),
      matchId: input.matchId,
      updatedAt: new Date().toISOString(),
      updatedByName: input.updatedByName,
      updatedByUserId: input.updatedByUserId,
      visitorPenaltyScore: getFixtureOverrideScoreInput(
        input,
        "visitorPenaltyScore",
        existing,
      ),
      visitorScore: getFixtureOverrideScoreInput(input, "visitorScore", existing),
    };
    await new AppRecordStore().save("fixture-overrides", override.matchId, override);
    invalidateFixtureCache();
    invalidatePlayerOfMatchCache();
    return;
  }

  private votingReaders() {
    return {
      accounts: () => this.readAccountProfiles(),
      playerRows: () => this.readPlayerDirectoryRows(),
      schedule: () => this.getFixtureMatchScheduleOverrides(),
    };
  }

  getPlayerSportsProfile(playerId: string) {
    return getPlayerSportsProfile(playerId, this.votingReaders());
  }

  getPlayerOfMatchData(voterUserId: string, voterPlayerId?: string) {
    return getPlayerOfMatchData(this.votingReaders(), voterUserId, voterPlayerId);
  }

  submitPlayerOfMatchVote(input: SubmitPlayerOfMatchVoteInput) {
    return submitPlayerOfMatchVote(input, this.votingReaders());
  }

  updatePlayerOfMatchMatch(input: UpdatePlayerOfMatchMatchInput) {
    return updatePlayerOfMatchMatch(input);
  }

  async getEquipmentAssignments(): Promise<EquipmentAssignment[]> {
    return new AppRecordStore().list("equipment-assignments");
  }

  async createEquipmentAssignment(input: CreateEquipmentAssignmentInput): Promise<void> {
    const assignment: EquipmentAssignment = {
      ...input,
      id: createId("equipment"),
      createdAt: new Date().toISOString(),
    };
    await new AppRecordStore().save("equipment-assignments", assignment.id, assignment);
    return;
  }

  async deleteEquipmentAssignment(assignmentId: string): Promise<void> {
    await new AppRecordStore().remove("equipment-assignments", assignmentId);
    return;
  }

  async upsertPaymentRecord(input: UpsertPaymentRecordInput): Promise<void> {
    return runPaymentMutation(() =>
      saveProviderPayment(input, (fee) => this.updatePlayerFeeStatus(fee)),
    );
  }

  private async readPlayerDirectoryRows() {
    const rows = await new DirectoryStore().list("players");
    return buildPlayerDirectoryRows(rows);
  }
  private async readAccountProfiles() {
    return (await new DirectoryStore().list(
      "accounts",
    )) as unknown as AccountProfileRecord[];
  }
  private async findAccountProfile(userId: string, username: string) {
    const profiles = await this.readAccountProfiles();
    const normalizedUsername = username.toLowerCase();

    return profiles.find(
      (profile) =>
        profile.userId === userId ||
        profile.username.toLowerCase() === normalizedUsername,
    );
  }

  private async findPlayerRecordForUser(user: AuthUser) {
    const lookupKeys = buildPlayerLookupKeys(user.playerId, user.id, user.name);
    const players = mapRowsToPlayers(await this.readPlayerDirectoryRows());

    return players.find((player) => playerMatchesLookup(player, lookupKeys)) ?? null;
  }

  private async findPlayerDirectoryItemForUser(user: AuthUser) {
    const lookupKeys = buildPlayerLookupKeys(user.playerId, user.id, user.name);
    const players = mapRowsToPlayerDirectoryItems(await this.readPlayerDirectoryRows());

    return (
      players.find((player) =>
        lookupSetsIntersect(
          buildPlayerLookupKeys(player.id, player.name, player.email, player.phone),
          lookupKeys,
        ),
      ) ?? null
    );
  }

  private async upsertAccountProfile(profile: AccountProfileRecord, createOnly = false) {
    await new DirectoryStore().saveAccount(profile, createOnly);
    return;
  }

  private async readFeeCalculatorRows(): Promise<FeeCalculatorRows> {
    const store = new FinanceStore();
    const [
      costs,
      actuals,
      playerStatuses,
      refundPolicy,
      matches,
      historicExpenseRows,
      expenses,
    ] = await Promise.all([
      store.list<FeeCalculatorCost>("costs"),
      store.list<FeeCalculatorActual>("actuals"),
      store.list<FeeCalculatorPlayerStatusRecord>("player_statuses"),
      store.list<FeeRefundPolicyRule>("refund_policy"),
      new MatchesStore().list(),
      store.source(HISTORICAL_EXPENSES_TITLE).catch(() => [] as unknown[][]),
      new PlayerExpenseStore().list(),
    ]);
    const historicCredits = mapClubExpenseRowsToPlayerCredits(historicExpenseRows);
    const expenseRows: unknown[][] = [
      ["pagado_por", "monto", "fecha"],
      ...historicCredits.map((credit) => [
        credit.playerName,
        credit.amount,
        `${credit.period}-01`,
      ]),
      ...expenses.map((expense) => [expense.playerName, expense.amount, expense.date]),
    ];

    return {
      costsRows: [
        feeCalculatorCostHeaders,
        ...costs.map((cost) =>
          buildFeeCalculatorCostWritableRow(feeCalculatorCostHeaders, cost),
        ),
      ],
      actualsRows: [
        feeCalculatorActualHeaders,
        ...actuals.map((actual) =>
          buildFeeCalculatorActualWritableRow(feeCalculatorActualHeaders, actual),
        ),
      ],
      playerStatusRows: [
        feeCalculatorPlayerStatusHeaders,
        ...playerStatuses.map((status) =>
          buildFeeCalculatorPlayerStatusWritableRow(
            feeCalculatorPlayerStatusHeaders,
            status,
          ),
        ),
      ],
      refundPolicyRows: [
        feeRefundPolicyHeaders,
        ...refundPolicy.map((rule) => [
          rule.fromPercent,
          rule.toPercent,
          rule.refundPercent,
        ]),
      ],
      matchRows: [matchStorageHeaders, ...matches.map(buildMatchStorageRow)],
      expenseRows,
    };
  }

  private async readDashboardRecords(): Promise<DashboardRecords> {
    const [rows, fees] = await Promise.all([
      this.readPlayerDirectoryRows(),
      new FinanceStore().list<FeeRecord>("fees"),
    ]);
    return {
      players: mapRowsToPlayers(rows),
      fees,
      message: "Datos financieros obtenidos desde Supabase.",
    };
  }

  private async readCashFlowTransactions() {
    return (await new FinanceStore().list<CashFlowTransactionRecord>("cash_flow")).filter(
      (row) => row.active !== false && row.amount !== 0,
    );
  }
}
