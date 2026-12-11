import "server-only";
import { buildYearPeriods } from "@/lib/fee-calculator/build-year-periods";

import { getDefaultRefundPolicy } from "@/lib/fee-calculator/get-default-refund-policy";

import { PaymentReceiptsStore } from "@/services/database/payment-receipts-store";
import { PaymentQuoteStore } from "@/services/database/payment-quote-store";
import { CashFlowInputError } from "@/lib/cash-flow-errors";
import { getAttendanceFixtureRival } from "@/lib/match-registration-form";
import {
  moneyCents,
  currentPaymentDate,
  playerPaymentSchema,
  paymentReceiptSchema,
  selectPaymentQuotas,
  assertReceiptReplay,
} from "@/lib/player-payment";
import type {
  PlayerPaymentData,
  PlayerAccountStatement,
  PaymentReceiptRecord,
  RegisterPlayerPaymentInput,
} from "@/types/player-payment";
import { MatchesStore } from "@/services/database/matches-store";
import { PlayerExpenseStore } from "@/services/database/player-expense-store";
import { matchAttendanceSchema } from "@/lib/match-attendance";
import type {
  MatchAttendanceData,
  UpsertMatchAttendanceInput,
  AttendanceMatch,
} from "@/types/match-attendance";
import {
  FinanceStore,
  financeTransaction,
  inFinanceTransaction,
} from "@/services/database/finance-store";
import { DirectoryStore } from "@/services/database/directory-store";
import {
  buildFundraisingLedger,
  hasActiveFundraisingBenefits,
  planFundraisingBenefit,
  ALL_FUNDRAISING_SOURCES,
  buildFundraisingAccount,
  splitFundraisingAmount,
  roundMoney,
} from "@/lib/fundraising";
import type {
  ApplyFundraisingBenefitInput,
  FundraisingBenefitApplication,
} from "@/types/fundraising";
import { unstable_cache } from "next/cache";

import {
  getLeagueClubMatchesForYear,
  LEAGUE_CACHE_TAG,
  withLeagueSnapshot,
} from "@/lib/league-fixture";
import { normalizeTeamProfileKey } from "@/lib/team-profiles";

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
import type { PaymentRecord, UpsertPaymentRecordInput } from "@/types/premium";
import type {
  PlayerOfMatchData,
  PlayerOfMatchVote,
  SubmitPlayerOfMatchVoteInput,
  UpdatePlayerOfMatchMatchInput,
} from "@/types/player-of-match";
import type {
  PlayerDirectoryData,
  PlayerDirectoryItem,
  UpsertPlayerInput,
} from "@/types/players";
import type { TeamProfile, TeamsData, UpsertTeamProfileInput } from "@/types/teams";
import type {
  CreatePlayerQuotaExpenseInput,
  PlayerQuotaExpense,
} from "@/types/player-expenses";
import {
  revalidateClubTag,
  FeeRecord,
  FeeCalculatorRows,
  CashFlowTransactionRecord,
  FinanceCalculationInputs,
  MatchRecord,
  PlayerOfMatchOverrideRecord,
  AccountProfileRecord,
  PlayerAttendanceSnapshotRecord,
  FeeCalculatorPlayerStatusRecord,
  DashboardRecords,
  DEFAULT_CACHE_TTL_SECONDS,
  DEFAULT_PAYMENT_CACHE_TTL_SECONDS,
  HISTORICAL_EXPENSES_TITLE,
  paymentHeaders,
  teamProfileHeaders,
  playerDirectoryHeaders,
  feeCalculatorCostHeaders,
  feeCalculatorActualHeaders,
  feeCalculatorPlayerStatusHeaders,
  feeRefundPolicyHeaders,
  mapRowsToPlayers,
  mapRowsToPlayerDirectoryItems,
  mapRowsToTeamProfiles,
  buildAccountProfile,
  buildAccountProfileFromInput,
  buildPlayerAttendanceSummary,
  countPlayerOfMatchWins,
  normalizePlayerInput,
  buildPlayerDirectoryWritableRow,
  normalizeTeamProfileInput,
  buildTeamProfileWritableRow,
  mapRowsToCashFlowTransactions,
  mapRowsToFeeCalculatorCostRecords,
  mapRowsToFeeCalculatorCosts,
  mapRowsToFeeCalculatorActuals,
  mapRowsToFeeCalculatorPlayerStatuses,
  mapRowsToRefundPolicy,
  mapRowsToMatches,
  mergePlayerOfMatchMatches,
  isEditablePlayerOfMatchRecord,
  getPlayerOfMatchRecordIdSet,
  findPlayerOfMatchRecordById,
  applyPlayerOfMatchOverrides,
  getFixtureOverrideArrayInput,
  getFixtureOverrideScoreInput,
  applyFixtureMatchScheduleOverrides,
  isPlayerOfMatchVoteFromVoter,
  buildPlayerOfMatchData,
  isPlayerOfMatchVotingOpen,
  findMatchPlayerName,
  canonicalizeMatchRecordsPlayers,
  mapClubExpenseRowsToPlayerCredits,
  buildFeeCalculatorData,
  buildCoachRecordsData,
  mapRowsToPaymentRecords,
  buildPaymentWritableRow,
  buildPlayersExport,
  buildFeesExport,
  buildIncomeExport,
  buildCashFlowExport,
  buildDashboardData,
  calculateExpectedFeeIncomeForCashFlow,
  buildCashFlowData,
  buildFallbackCashFlowData,
  buildFeeCalculatorOperatingCostCashFlowTransactions,
  getCashFlowLedgerPeriods,
  addMonthsToPeriod,
  buildFallbackDashboardData,
  buildPlayerFromFees,
  playerMatchesLookup,
  buildPlayerProfile,
  buildPlayerMonthMatchSummary,
  feePlayerCalculationMatchesLookup,
  feePlayerMatchSummaryMatchesLookup,
  isDroppedPlayer,
  normalizeClubPlayerName,
  createClubPlayerId,
  buildPlayerLookupKeys,
  lookupSetsIntersect,
  normalizeFeeCalculatorCostInput,
  normalizeCashFlowTransactionInput,
  normalizeFeeCalculatorActualInput,
  normalizeFeeRefundPolicyInput,
  buildFeeCalculatorCostWritableRow,
  buildFeeCalculatorActualWritableRow,
  normalizeFeeCalculatorPlayerStatusInput,
  buildFeeCalculatorPlayerStatusWritableRow,
  uniquePlayerNames,
  calculatePlayerCostShare,
  mergeInferredFeeCalculatorActuals,
  isCostActiveForPeriod,
  getPreviousPeriod,
  parseClubDateTime,
  getCurrentPeriod,
  formatClubFormTimestamp,
  normalizeDatabaseError,
  assertValidPeriod,
  getTodayIsoDate,
  createId,
  invalidateDashboardCache,
  invalidateAccountCache,
  invalidatePremiumCache,
  invalidatePlayersCache,
  invalidateTeamsCache,
  invalidateFeeCalculatorCache,
  invalidateCashFlowCache,
  invalidatePlayerOfMatchCache,
  invalidateFixtureCache,
  directoryCodec,
  financeCodec,
  matchStorageHeaders,
  buildMatchStorageRow,
  matchesCodec,
} from "@/services/database/record-codecs";

export class ClubOperations {
  async getAccountProfile(user: AuthUser) {
    try {
      const loadProfile = (leagueRevision = "") =>
        unstable_cache(
          async (accountUser: AuthUser) => this.buildCachedAccountProfile(accountUser),
          [
            "club-account-profile-v4",
            ...this.getProfileCacheIdentity(),
            getCurrentPeriod(),
            leagueRevision,
          ],
          {
            revalidate: false,
            tags: [
              "club:account-profile",
              "club:accounts",
              "club:players",
              "club:account-statistics",
              LEAGUE_CACHE_TAG,
            ],
          },
        )(user);
      return await (user.role === "player"
        ? withLeagueSnapshot(loadProfile)
        : loadProfile());
    } catch (error) {
      const serviceError = normalizeDatabaseError(error);
      return {
        profile: buildAccountProfile(user),
        source: {
          provider: "postgresql" as const,
          status: "error" as const,
          message: serviceError.message,
          cachedAt: new Date().toISOString(),
          revalidateSeconds: 0,
        },
      };
    }
  }

  private async buildCachedAccountProfile(user: AuthUser) {
    const [account, player] = await Promise.all([
      this.findAccountProfile(user.id, user.username),
      user.role === "player" ? this.findPlayerRecordForUser(user) : null,
    ]);
    const [attendanceMatches, playerOfMatchData] = player
      ? await Promise.all([
          this.readPlayerOfMatchMatches(),
          this.getPlayerOfMatchData(user.id, user.playerId),
        ])
      : [[], null];
    const attendance = player
      ? buildPlayerAttendanceSummary(
          player,
          canonicalizeMatchRecordsPlayers(attendanceMatches, [player]),
        )
      : undefined;

    if (player && attendance) {
      await this.upsertPlayerAttendanceSnapshot({
        ...attendance,
        id: `attendance-${attendance.seasonYear}-${player.id}`,
        playerId: player.id,
        playerName: player.name,
        updatedAt: new Date().toISOString(),
      }).catch(() => undefined);
    }

    return {
      profile: buildAccountProfile(
        user,
        account,
        player,
        attendance,
        player && playerOfMatchData
          ? countPlayerOfMatchWins(player, playerOfMatchData.matches)
          : 0,
      ),
      source: {
        provider: "postgresql" as const,
        status: "ready" as const,
        message: "Cuenta obtenida desde PostgreSQL.",
        cachedAt: new Date().toISOString(),
        revalidateSeconds: 0,
      },
    };
  }

  private getProfileCacheIdentity() {
    return [
      "directory-postgresql-v1",
      "finance-postgresql-v1",
      "matches-postgresql-v1",
      process.env.SUPABASE_URL ?? "postgresql-database",
    ];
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
      const ledgerPeriods = getCashFlowLedgerPeriods(period);
      const inputs = await this.readFinanceCalculationInputs();
      const [transactions, feeIncomeByPeriod, operatingCostTransactions] =
        await Promise.all([
          inputs?.transactions ?? this.readCashFlowTransactions(),
          this.readFeeIncomeByPeriod(ledgerPeriods, inputs),
          this.readFeeCalculatorOperatingCostTransactions(ledgerPeriods, inputs),
        ]);
      const realManualTransactions = transactions.filter(
        (transaction) => transaction.scenario === "real",
      );
      const draftManualTransactions = transactions.filter(
        (transaction) => transaction.scenario === "draft",
      );
      const realCashFlowTransactions = [
        ...realManualTransactions,
        ...operatingCostTransactions,
      ];
      const draftCashFlowTransactions = [
        ...draftManualTransactions,
        ...operatingCostTransactions,
      ];
      const expectedFeeIncome = feeIncomeByPeriod.get(period) ?? 0;

      return buildCashFlowData({
        period,
        transactions: realCashFlowTransactions,
        draftTransactions: draftCashFlowTransactions,
        feeIncomeByPeriod,
        status:
          realCashFlowTransactions.length === 0 &&
          draftCashFlowTransactions.length === 0 &&
          expectedFeeIncome === 0
            ? "empty"
            : "ready",
        message:
          realCashFlowTransactions.length === 0 &&
          draftCashFlowTransactions.length === 0 &&
          expectedFeeIncome === 0
            ? "PostgreSQL conectado, sin movimientos ni cuotas calculadas."
            : "Cash Flow obtenido desde Supabase y el calculador de cuota.",
        cachedAt,
        revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
      });
    } catch {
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
    const [playerRecords, teamRecords] = await Promise.all([
      new DirectoryStore().list("players"),
      new DirectoryStore().list("teams"),
    ]);
    const player = playerRecords.find((candidate) => candidate.id === input.playerId);
    if (!player || player.status !== "active") {
      throw new CashFlowInputError("Elegí un jugador activo del plantel.");
    }
    const rival = input.rivalId
      ? teamRecords.find((candidate) => candidate.id === input.rivalId)
      : undefined;
    if (input.rivalId && !rival) {
      throw new CashFlowInputError("El rival seleccionado ya no está disponible.");
    }
    const expense = await new PlayerExpenseStore().create(
      input,
      { id: player.id!, name: String(player.name ?? "") },
      rival ? { id: rival.id!, name: String(rival.name ?? "") } : undefined,
      actor,
    );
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
    const [playerRecords, teamRecords] = await Promise.all([
      new DirectoryStore().list("players"),
      new DirectoryStore().list("teams"),
    ]);
    const player = playerRecords.find((candidate) => candidate.id === input.playerId);
    if (!player) throw new CashFlowInputError("Elegí un jugador válido del plantel.");
    const rival = input.rivalId
      ? teamRecords.find((candidate) => candidate.id === input.rivalId)
      : undefined;
    if (input.rivalId && !rival) {
      throw new CashFlowInputError("El rival seleccionado ya no está disponible.");
    }
    const expense = await new PlayerExpenseStore().update(
      id,
      input,
      { id: player.id!, name: String(player.name ?? "") },
      rival ? { id: rival.id!, name: String(rival.name ?? "") } : undefined,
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

    const transaction = normalizeCashFlowTransactionInput(input);

    const records = await new FinanceStore().list<CashFlowTransactionRecord>("cash_flow");
    const existingTransaction = records.find((item) => item.id === transaction.id);
    if (existingTransaction?.id.startsWith("player-expense-")) {
      throw new CashFlowInputError(
        "Este gasto se administra desde su registro de jugador y no se puede editar aquí.",
      );
    }
    if (existingTransaction?.incomeKind === "fundraising") {
      const applications = await this.readFundraisingBenefits();
      if (hasActiveFundraisingBenefits(applications, existingTransaction.id)) {
        throw new CashFlowInputError(
          "Esta recaudación ya tiene beneficios aplicados y no se puede modificar.",
        );
      }
    }
    if (transaction.incomeKind === "fundraising") {
      if (
        transaction.type !== "income" ||
        transaction.scenario !== "real" ||
        transaction.repeatsMonthly
      ) {
        throw new CashFlowInputError(
          "La recaudación debe ser un ingreso real de una sola vez.",
        );
      }
      const playersRows = [
        playerDirectoryHeaders,
        ...(await new DirectoryStore().list("players")).map((player) =>
          buildPlayerDirectoryWritableRow(playerDirectoryHeaders, player as never),
        ),
      ];
      const players = mapRowsToPlayers(playersRows);
      const playerMap = new Map(players.map((player) => [player.id, player]));
      let allocations;
      try {
        allocations = splitFundraisingAmount(
          transaction.amount,
          transaction.participantPlayerIds ?? [],
        );
      } catch {
        throw new CashFlowInputError(
          "Ingresá un monto válido y seleccioná al menos un jugador.",
        );
      }
      transaction.fundraisingAllocations = allocations.map((allocation) => {
        const player = playerMap.get(allocation.playerId);
        if (!player)
          throw new CashFlowInputError(
            "Uno de los jugadores seleccionados ya no existe en el plantel.",
          );
        return { ...allocation, playerName: player.name };
      });
      transaction.amount = roundMoney(transaction.amount);
    }

    await new FinanceStore().save("cash_flow", {
      ...transaction,
      id: transaction.id || createId("cash-flow"),
      active: existingTransaction?.active ?? true,
      source: "manual",
      createdAt: existingTransaction?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    return;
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

    const records = await new FinanceStore().list<CashFlowTransactionRecord>("cash_flow");
    const source = records.find((item) => item.id === transactionId);
    if (source?.id.startsWith("player-expense-")) {
      throw new CashFlowInputError(
        "Este gasto se administra desde su registro de jugador y no se puede eliminar aquí.",
      );
    }
    if (
      source?.incomeKind === "fundraising" &&
      hasActiveFundraisingBenefits(await this.readFundraisingBenefits(), transactionId)
    ) {
      throw new CashFlowInputError(
        "Esta recaudación ya tiene beneficios aplicados y no se puede eliminar.",
      );
    }

    if (source)
      await new FinanceStore().save("cash_flow", {
        ...source,
        active: false,
        updatedAt: new Date().toISOString(),
      });
    return;
  }

  async getPlayersData(): Promise<PlayerDirectoryData> {
    const cachedAt = new Date().toISOString();

    try {
      const rows = await this.readPlayerDirectoryRows();
      const players = mapRowsToPlayerDirectoryItems(rows);

      return {
        players,
        emptyState: {
          title: players.length === 0 ? "Sin jugadores cargados" : "Base de jugadores",
          description:
            players.length === 0
              ? "Cargá jugadores para que el calculador pueda calcular cuotas aunque todavía no hayan jugado partidos."
              : "Jugadores administrados desde el ABM de la app.",
        },
        source: {
          provider: "postgresql",
          status: players.length === 0 ? "empty" : "ready",
          message:
            players.length === 0
              ? "PostgreSQL conectado, sin jugadores cargados."
              : "Jugadores obtenidos desde Supabase.",
          cachedAt,
          revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
        },
      };
    } catch (error) {
      const serviceError = normalizeDatabaseError(error);

      return {
        players: [],
        emptyState: {
          title: "No se pudieron obtener jugadores",
          description: serviceError.message,
        },
        source: {
          provider: "postgresql",
          status: "error",
          message: serviceError.message,
          cachedAt,
          revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
        },
      };
    }
  }

  async upsertPlayer(input: UpsertPlayerInput): Promise<void> {
    await new DirectoryStore().mutate("players", (records) => {
      const players = records as unknown as PlayerDirectoryItem[];
      const existing =
        players.find((p) => p.id === input.id) ??
        (!input.id
          ? players.find((p) => p.name.toLowerCase() === input.name.trim().toLowerCase())
          : undefined);
      return normalizePlayerInput(
        input,
        new Set(players.map((p) => p.id)),
        new Date().toISOString(),
        input.id || existing?.id,
        existing,
      );
    });
    invalidatePlayersCache();
    return;
  }

  async replacePlayers(players: UpsertPlayerInput[]): Promise<void> {
    const ids = new Set<string>();
    const normalized = players.map((p) => {
      const player = normalizePlayerInput(
        { ...p, status: "active" },
        ids,
        new Date().toISOString(),
      );
      ids.add(player.id);
      return player;
    });
    await new DirectoryStore().replacePlayers(normalized);
    invalidatePlayersCache();
    invalidateDashboardCache();
    invalidateFeeCalculatorCache();
    invalidateCashFlowCache();
    return;
  }

  async deletePlayer(playerId: string): Promise<void> {
    await new DirectoryStore().deletePlayer(playerId);
    invalidatePlayersCache();
    return;
  }

  async getTeamsData(): Promise<TeamsData> {
    const cachedAt = new Date().toISOString();

    try {
      const rows = await this.readTeamProfileRows();
      const teams = mapRowsToTeamProfiles(rows);

      return {
        teams,
        emptyState: {
          title: teams.length === 0 ? "Sin equipos cargados" : "Equipos",
          description:
            teams.length === 0
              ? "Cargá nombres cortos y escudos para mejorar las placas y cards del fixture."
              : "Equipos administrados desde la app.",
        },
        source: {
          provider: "postgresql",
          status: teams.length === 0 ? "empty" : "ready",
          message:
            teams.length === 0
              ? "PostgreSQL conectado, sin equipos cargados."
              : "Equipos obtenidos desde Supabase.",
          cachedAt,
          revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
        },
      };
    } catch (error) {
      const serviceError = normalizeDatabaseError(error);

      return {
        teams: [],
        emptyState: {
          title: "No se pudieron obtener equipos",
          description: serviceError.message,
        },
        source: {
          provider: "postgresql",
          status: "error",
          message: serviceError.message,
          cachedAt,
          revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
        },
      };
    }
  }

  async upsertTeamProfile(input: UpsertTeamProfileInput): Promise<void> {
    await new DirectoryStore().mutate("teams", (records) => {
      const existing = (records as unknown as TeamProfile[]).find(
        (t) =>
          t.id === input.id ||
          (!input.id &&
            normalizeTeamProfileKey(t.name) === normalizeTeamProfileKey(input.name)),
      );
      return normalizeTeamProfileInput(
        input,
        new Date().toISOString(),
        input.id || existing?.id,
        existing,
      );
    });
    invalidateTeamsCache();
    return;
  }

  async getFeeCalculatorData(period = getCurrentPeriod()): Promise<FeeCalculatorData> {
    const cachedAt = new Date().toISOString();

    try {
      assertValidPeriod(period);
      const [data] = await this.buildFeeCalculatorDataForPeriods([period], cachedAt);

      return data;
    } catch (error) {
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

    // Payment ownership is pinned to stable account/player identifiers. Display
    // names are editable and must never choose whose debt is being paid.
    const { playersRows, account, fees, financialRows, ledger } =
      await this.readFinanceCalculationInputs(user);
    const directory = mapRowsToPlayerDirectoryItems(playersRows);
    const identifiers = [account?.playerId, user.playerId, user.id, user.username].filter(
      (id): id is string => Boolean(id),
    );
    const directoryPlayer = identifiers
      .map(
        (id) =>
          directory.find((player) => player.id === id) ||
          directory.find((player) => player.id === createClubPlayerId(id)),
      )
      .find(Boolean);
    if (!directoryPlayer)
      throw new Error("No encontramos un jugador asociado a tu cuenta.");
    const costs = mapRowsToFeeCalculatorCostRecords(financialRows.costsRows);
    const current = currentPaymentDate().slice(0, 7);
    const starts = [
      ...costs.map((c) => c.startPeriod),
      ...fees.filter((f) => f.playerId === directoryPlayer.id).map((f) => f.period),
    ]
      .filter((p) => /^\d{4}-\d{2}$/.test(p) && p <= current)
      .sort();
    const periods: string[] = [];
    const playerFees = new Map<string, FeeRecord>();
    for (const fee of fees) {
      if (fee.playerId === directoryPlayer.id && !playerFees.has(fee.period))
        playerFees.set(fee.period, fee);
    }
    if (starts[0]) {
      let period = starts[0];
      while (period <= current) {
        if (playerFees.get(period)?.status !== "paid") periods.push(period);
        period = addMonthsToPeriod(period, 1);
      }
    }
    // Reuse this request's fresh inputs. Do not cache balances across requests:
    // the same path is also used to revalidate a payment inside its transaction.
    const calculations = await this.buildFeeCalculatorDataForPeriods(
      periods,
      undefined,
      ledger,
      { playersRows, financialRows },
    );
    const quotas: PlayerPaymentData["quotas"] = [],
      undefinedPeriods: string[] = [];
    for (const data of calculations) {
      if (data.source.status === "error")
        throw new Error("No se pudo calcular la deuda actual.");
      const fee = playerFees.get(data.period);
      if (fee?.status === "paid") continue;
      const calculation = data.playerCalculations.find(
        (p) => p.playerId === directoryPlayer.id,
      );
      if (data.summary.quotaStatus !== "defined") {
        if (data.costs.some((c) => isCostActiveForPeriod(c, data.period)))
          undefinedPeriods.push(data.period);
        continue;
      }
      const amount = calculation?.finalQuota ?? fee?.amount ?? 0;
      if (amount > 0)
        quotas.push({ period: data.period, amountCents: moneyCents(amount) });
    }
    return {
      playerId: directoryPlayer.id,
      playerName: directoryPlayer.name,
      quotas,
      totalDebtCents: quotas.reduce((sum, q) => sum + q.amountCents, 0),
      undefinedPeriods,
    };
  }

  async getPlayerAccountStatement(playerId: string): Promise<PlayerAccountStatement> {
    const { playersRows, fees, financialRows, ledger } =
      await this.readFinanceCalculationInputs();
    const lookupKeys = buildPlayerLookupKeys(playerId);
    const directoryPlayer = mapRowsToPlayerDirectoryItems(playersRows).find((player) =>
      lookupSetsIntersect(buildPlayerLookupKeys(player.id, player.name), lookupKeys),
    );
    if (!directoryPlayer) throw new Error("No se encontró el jugador.");

    const costs = mapRowsToFeeCalculatorCostRecords(financialRows.costsRows);
    const current = currentPaymentDate().slice(0, 7);
    const playerFees = new Map<string, FeeRecord>();
    for (const fee of fees) {
      if (fee.playerId === directoryPlayer.id && !playerFees.has(fee.period))
        playerFees.set(fee.period, fee);
    }
    const starts = [...costs.map((cost) => cost.startPeriod), ...playerFees.keys()]
      .filter((period) => /^\d{4}-\d{2}$/.test(period) && period <= current)
      .sort();
    const periods: string[] = [];
    if (starts[0]) {
      let period = starts[0];
      while (period <= current) {
        periods.push(period);
        period = addMonthsToPeriod(period, 1);
      }
    }
    const calculations = await this.buildFeeCalculatorDataForPeriods(
      periods,
      undefined,
      ledger,
      { playersRows, financialRows },
    );
    const statementPeriods: PlayerAccountStatement["periods"] = [];
    for (const calculationData of calculations) {
      if (calculationData.source.status === "error")
        throw new Error("No se pudo calcular la cuenta corriente.");
      const fee = playerFees.get(calculationData.period);
      const playerCalculation = calculationData.playerCalculations.find(
        (candidate) => candidate.playerId === directoryPlayer.id,
      );
      const amount =
        fee?.status === "paid"
          ? fee.amount
          : (playerCalculation?.finalQuota ?? fee?.amount ?? 0);
      if (amount <= 0) continue;
      statementPeriods.push({
        period: calculationData.period,
        amountCents: moneyCents(amount),
        paid: fee?.status === "paid",
        paidAt: fee?.paidAt ?? "",
      });
    }
    const totalChargedCents = statementPeriods.reduce(
      (sum, period) => sum + period.amountCents,
      0,
    );
    const totalPaidCents = statementPeriods.reduce(
      (sum, period) => sum + (period.paid ? period.amountCents : 0),
      0,
    );
    return {
      totalChargedCents,
      totalPaidCents,
      balanceCents: totalChargedCents - totalPaidCents,
      periods: statementPeriods.sort((a, b) => b.period.localeCompare(a.period)),
    };
  }

  private async readFinanceCalculationInputs(
    user?: Pick<AuthUser, "id" | "username">,
  ): Promise<FinanceCalculationInputs> {
    const snapshot = await new PaymentQuoteStore().read(
      HISTORICAL_EXPENSES_TITLE,
      user?.id ?? "",
      user?.username ?? "",
    );
    const directoryRows = (
      kind: "players",
      records: Record<string, unknown>[],
    ): unknown[][] => {
      const codec = directoryCodec[kind];
      return [codec.headers, ...records.map((r) => codec.row(codec.headers, r as never))];
    };
    const financeRows = (
      kind: "costs" | "actuals" | "player_statuses" | "refund_policy" | "cash_flow",
    ): unknown[][] => {
      const codec = financeCodec[kind];
      return [
        codec.headers,
        ...snapshot[kind].map((r) => codec.row(codec.headers, r as never)),
      ];
    };
    const transactions = mapRowsToCashFlowTransactions(financeRows("cash_flow"));
    const historicCredits = mapClubExpenseRowsToPlayerCredits(snapshot.expenses);
    const expenseRows: unknown[][] = [
      ["pagado_por", "monto", "fecha"],
      ...historicCredits.map((credit) => [
        credit.playerName,
        credit.amount,
        `${credit.period}-01`,
      ]),
      ...snapshot.player_expenses.map((expense) => [
        expense.playerName,
        expense.amount,
        expense.date,
      ]),
    ];
    return {
      playersRows: directoryRows("players", snapshot.players),
      account: user
        ? snapshot.accounts.find(
            (profile) =>
              profile.userId === user.id ||
              profile.username.toLowerCase() === user.username.toLowerCase(),
          )
        : undefined,
      fees: snapshot.fees,
      financialRows: {
        costsRows: financeRows("costs"),
        actualsRows: financeRows("actuals"),
        playerStatusRows: financeRows("player_statuses"),
        refundPolicyRows: financeRows("refund_policy"),
        matchRows: [matchStorageHeaders, ...snapshot.matches.map(buildMatchStorageRow)],
        expenseRows,
      },
      transactions,
      ledger: buildFundraisingLedger(transactions, snapshot.benefits),
    };
  }

  async registerPlayerPayment(
    user: AuthUser,
    input: RegisterPlayerPaymentInput,
  ): Promise<PaymentReceiptRecord> {
    if (user.role !== "player") throw new Error("No autorizado.");
    const parsed = playerPaymentSchema.parse(input);
    const receipt = paymentReceiptSchema.parse(input.receipt);
    const record = await financeTransaction(async () => {
      const store = new PaymentReceiptsStore();
      const existing = await store.find(parsed.id);
      if (existing) {
        assertReceiptReplay(existing, user.id, {
          expectedQuotas: parsed.expectedQuotas,
          sha256: receipt.sha256,
          secondSha256: receipt.secondReceipt?.sha256,
        });
        return existing;
      }
      const data = await this.getPlayerPaymentData(user);
      const { selected, total } = selectPaymentQuotas(data, parsed.expectedQuotas);
      const record: PaymentReceiptRecord = {
        id: parsed.id,
        userId: user.id,
        playerId: data.playerId,
        playerName: data.playerName,
        totalCents: total,
        createdAt: new Date().toISOString(),
        ...receipt,
        quotas: selected,
      };
      await store.insert(record);
      const fees = await new FinanceStore().list<FeeRecord>("fees");
      for (const quota of selected) {
        const existing = fees.find(
          (f) => f.playerId === data.playerId && f.period === quota.period,
        );
        await new FinanceStore().save("fees", {
          ...existing,
          id: existing?.id || createId("fee"),
          playerId: data.playerId,
          period: quota.period,
          amount: quota.amountCents / 100,
          status: "paid",
          paidAt: currentPaymentDate(),
        });
      }
      return record;
    });
    invalidateFeeCalculatorCache();
    invalidateDashboardCache();
    invalidateCashFlowCache();
    invalidatePremiumCache();
    return record;
  }

  async getMatchAttendanceData(): Promise<MatchAttendanceData> {
    const [matches, directory] = await Promise.all([
      new MatchesStore().list({ includeParticipants: true }),
      this.getPlayersData(),
    ]);
    if (directory.source.status === "error")
      throw new Error("No se pudo obtener el plantel.");
    const playerRecords = mapRowsToPlayers([
      playerDirectoryHeaders,
      ...directory.players.map((player) =>
        buildPlayerDirectoryWritableRow(playerDirectoryHeaders, player),
      ),
    ]);
    const availablePlayers = new Set(directory.players.map(({ id }) => id));
    return {
      matches: matches.map((match) => {
        const recorded =
          match.participants ??
          match.players.map((playerName) => ({ playerName, playerId: undefined }));
        const participants = recorded.map(({ playerName, playerId }) => ({
          playerName,
          playerId: playerId ?? matchesCodec.resolvePlayerId(playerName, playerRecords),
        }));
        return {
          ...match,
          participants,
          participantPlayerIds: participants
            .map(({ playerId }) => playerId)
            .filter((id): id is string => Boolean(id && availablePlayers.has(id))),
        };
      }),
      players: directory.players,
      source: {
        provider: "postgresql",
        status: matches.length ? "ready" : "empty",
        message: "Partidos y asistencias.",
        cachedAt: new Date().toISOString(),
        revalidateSeconds: 0,
      },
    };
  }

  async upsertMatchAttendance(input: UpsertMatchAttendanceInput): Promise<string> {
    const parsed = matchAttendanceSchema.parse(input);
    const [matches, directory] = await Promise.all([
      new MatchesStore().list(),
      this.getPlayersData(),
    ]);
    if (directory.source.status === "error")
      throw new Error("No se pudo obtener el plantel.");
    const existing = parsed.id
      ? matches.find((match) => match.id === parsed.id)
      : parsed.fixtureId
        ? matches.find((match) => match.fixtureId === parsed.fixtureId)
        : undefined;
    if (parsed.id && !existing) throw new Error("No se encontró el partido para editar.");
    const rival =
      existing?.rival ??
      (parsed.fixtureId
        ? await getAttendanceFixtureRival(parsed.fixtureId, parsed.date)
        : parsed.rival);
    if (!rival) throw new Error("No se encontró el partido en el fixture.");
    const participants: { playerId?: string; playerName: string }[] =
      parsed.playerIds.map((id) => {
        const player = directory.players.find((player) => player.id === id);
        if (!player) throw new Error("Uno de los jugadores seleccionados ya no existe.");
        return { playerId: player.id, playerName: player.name };
      });
    const playerRecords = mapRowsToPlayers([
      playerDirectoryHeaders,
      ...directory.players.map((player) =>
        buildPlayerDirectoryWritableRow(playerDirectoryHeaders, player),
      ),
    ]);
    // Keep historical participants absent from the current directory when editing.
    for (const name of existing?.players ?? []) {
      if (!matchesCodec.resolvePlayerId(name, playerRecords))
        participants.push({ playerName: name });
    }
    const saved: AttendanceMatch = {
      fixtureId: existing?.fixtureId ?? parsed.fixtureId,
      id: existing?.id || createId("match"),
      date: parsed.date,
      period: parsed.date.slice(0, 7),
      rival,
      sourceType: parsed.sourceType,
      venue: parsed.venue,
      coachAttended: parsed.coachAttended,
      players: participants.map((p) => p.playerName),
      loadedAt:
        existing?.loadedAt ||
        parseClubDateTime(formatClubFormTimestamp(new Date())) ||
        parsed.date,
    };
    await new MatchesStore().save(saved, participants);
    invalidateFeeCalculatorCache();
    invalidateDashboardCache();
    invalidateCashFlowCache();
    invalidatePlayerOfMatchCache();
    revalidateClubTag("club:account-profile");
    return saved.id;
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
    providedInputs?: {
      playersRows: unknown[][];
      financialRows: FeeCalculatorRows;
    },
  ) {
    const [
      {
        costsRows,
        actualsRows,
        playerStatusRows,
        refundPolicyRows,
        matchRows,
        expenseRows,
      },
      cachedPlayersRows,
      ledger,
    ] = await Promise.all([
      providedInputs?.financialRows ?? this.readFeeCalculatorRows(),
      providedInputs?.playersRows ?? this.readPlayerDirectoryRows(),
      providedLedger ? Promise.resolve(providedLedger) : this.readFundraisingLedger(),
    ]);
    const playersRows = cachedPlayersRows;
    const players = mapRowsToPlayers(playersRows);
    const costs = mapRowsToFeeCalculatorCosts(costsRows);
    const actuals = mapRowsToFeeCalculatorActuals(actualsRows);
    const playerStatuses = mapRowsToFeeCalculatorPlayerStatuses(playerStatusRows);
    const refundPolicy = mapRowsToRefundPolicy(refundPolicyRows);
    const matches = mapRowsToMatches(matchRows, players);
    const expenseCredits = mapClubExpenseRowsToPlayerCredits(expenseRows);
    const status = players.length === 0 && costs.length === 0 ? "empty" : "ready";
    const message =
      players.length === 0 && costs.length === 0
        ? "PostgreSQL conectado, sin costos del calculador cargados."
        : "Calculador de cuota obtenido desde Supabase.";

    return periods.map((period) => ({
      ...buildFeeCalculatorData({
        benefitDiscounts: Object.fromEntries(
          players.map((player) => [
            player.id,
            roundMoney(
              ledger.applications
                .filter((application) => application.period === period)
                .reduce(
                  (total, application) =>
                    total +
                    (application.allocations.find(
                      (allocation) => allocation.playerId === player.id,
                    )?.amount ?? 0),
                  0,
                ),
            ),
          ]),
        ),
        period,
        players,
        costs,
        actuals,
        playerStatuses,
        refundPolicy,
        matches,
        expenseCredits,
        status,
        message,
        cachedAt,
        revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
      }),
      benefitCostShares: Object.fromEntries(
        costs
          .filter((cost) => cost.type === "custom" && isCostActiveForPeriod(cost, period))
          .map((cost) => [
            cost.id,
            Object.fromEntries(
              players.map((player) => [
                player.id,
                calculatePlayerCostShare(
                  cost,
                  costs,
                  actuals,
                  period,
                  "forecast",
                  player,
                ),
              ]),
            ),
          ]),
      ),
      fundraisingSources: ledger.sources,
      benefitApplications: ledger.applications,
      benefitEvents: ledger.events,
    }));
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
          ...this.getProfileCacheIdentity(),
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
    if (!inFinanceTransaction()) {
      await financeTransaction(() => this.updatePlayerFeeStatus(input));
      invalidateFeeCalculatorCache();
      invalidateDashboardCache();
      invalidateCashFlowCache();
      invalidatePremiumCache();
      return;
    }

    assertValidPeriod(input.period);
    const store = new FinanceStore();
    const existing = (await store.list<FeeRecord>("fees")).find(
      (f) => f.playerId === input.playerId && f.period === input.period,
    );
    const player = mapRowsToPlayers(await this.readPlayerDirectoryRows()).find(
      (p) => p.id === input.playerId,
    );
    if (!player && !existing) throw new Error("No se encontró el jugador.");
    await store.save("fees", {
      ...existing,
      id: existing?.id || createId("fee"),
      playerId: input.playerId,
      period: input.period,
      amount: existing?.amount ?? player?.monthlyFee ?? 0,
      status: input.status === "paid" ? "paid" : "pending",
      paidAt: input.status === "paid" ? getTodayIsoDate() : "",
    });
    return;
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

  async getPlayerOfMatchData(
    voterUserId: string,
    voterPlayerId?: string,
  ): Promise<PlayerOfMatchData> {
    const cachedAt = new Date().toISOString();

    try {
      const [
        sheetMatches,
        fixtureMatches,
        votes,
        accountProfiles,
        playerRows,
        overrides,
        fixtureOverrides,
      ] = await Promise.all([
        this.readPlayerOfMatchMatches(),
        getLeagueClubMatchesForYear().catch(() => []),
        this.readPlayerOfMatchVotes(),
        this.readAccountProfiles().catch(() => []),
        this.readPlayerDirectoryRows().catch(() => []),
        this.readPlayerOfMatchOverrides(),
        this.getFixtureMatchScheduleOverrides(),
      ]);
      const adjustedFixtureMatches = applyFixtureMatchScheduleOverrides(
        fixtureMatches,
        fixtureOverrides,
      );
      const players = mapRowsToPlayers(playerRows).filter(
        (player) => !isDroppedPlayer(player),
      );
      const matches = canonicalizeMatchRecordsPlayers(
        applyPlayerOfMatchOverrides(
          mergePlayerOfMatchMatches(sheetMatches, adjustedFixtureMatches),
          overrides,
        ),
        players,
      );
      const currentProfile = accountProfiles.find(
        (profile) => profile.userId === voterUserId,
      );
      const currentPlayerLookupKeys = buildPlayerLookupKeys(
        voterPlayerId,
        voterUserId,
        currentProfile?.name,
        currentProfile?.username,
      );
      const currentPlayer = players.find((player) =>
        playerMatchesLookup(player, currentPlayerLookupKeys),
      );
      const voterLookupKeys = buildPlayerLookupKeys(
        voterUserId,
        voterPlayerId,
        currentProfile?.name,
        currentProfile?.username,
        currentPlayer?.id,
        currentPlayer?.name,
        currentPlayer?.email,
        currentPlayer?.phone,
      );
      const voterVotes = votes.filter((vote) =>
        isPlayerOfMatchVoteFromVoter(vote, voterLookupKeys),
      );

      return buildPlayerOfMatchData({
        accountProfiles,
        cachedAt,
        currentPlayerId: voterPlayerId,
        currentUserId: voterUserId,
        matches,
        players,
        revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
        status: matches.length === 0 ? "empty" : "ready",
        votes,
        voterVotes,
      });
    } catch (error) {
      const serviceError = normalizeDatabaseError(error);

      return buildPlayerOfMatchData({
        accountProfiles: [],
        cachedAt,
        currentPlayerId: voterPlayerId,
        currentUserId: voterUserId,
        matches: [],
        message: serviceError.message,
        players: [],
        revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
        status: "error",
        votes: [],
        voterVotes: [],
      });
    }
  }

  async submitPlayerOfMatchVote(input: SubmitPlayerOfMatchVoteInput): Promise<void> {
    const [sheetMatches, fixtureMatches, votes, overrides, fixtureOverrides, playerRows] =
      await Promise.all([
        this.readPlayerOfMatchMatches(),
        getLeagueClubMatchesForYear().catch(() => []),
        this.readPlayerOfMatchVotes(),
        this.readPlayerOfMatchOverrides(),
        this.getFixtureMatchScheduleOverrides(),
        this.readPlayerDirectoryRows().catch(() => []),
      ]);
    const adjustedFixtureMatches = applyFixtureMatchScheduleOverrides(
      fixtureMatches,
      fixtureOverrides,
    );
    const players = mapRowsToPlayers(playerRows).filter(
      (player) => !isDroppedPlayer(player),
    );
    const matches = canonicalizeMatchRecordsPlayers(
      applyPlayerOfMatchOverrides(
        mergePlayerOfMatchMatches(sheetMatches, adjustedFixtureMatches),
        overrides,
      ),
      players,
    );
    const match = findPlayerOfMatchRecordById(matches, input.matchId);

    if (!match) {
      throw new DataServiceError(
        "No se encontro el partido para votar.",
        "CONFIGURATION_ERROR",
      );
    }

    if (!isPlayerOfMatchVotingOpen(match)) {
      throw new DataServiceError(
        "La votacion de este partido todavia no esta abierta o ya cerro.",
        "CONFIGURATION_ERROR",
      );
    }

    const voterLookupKeys = buildPlayerLookupKeys(
      input.voterUserId,
      input.voterPlayerId,
      input.voterName,
    );

    if (
      votes.some(
        (vote) =>
          getPlayerOfMatchRecordIdSet(match).has(vote.matchId) &&
          isPlayerOfMatchVoteFromVoter(vote, voterLookupKeys),
      )
    ) {
      throw new DataServiceError(
        "Ya votaste a este partido con este usuario.",
        "CONFIGURATION_ERROR",
      );
    }

    const firstVotePlayerName = findMatchPlayerName(
      match.players,
      input.firstVotePlayerName,
    );
    const secondVotePlayerName = findMatchPlayerName(
      match.players,
      input.secondVotePlayerName,
    );

    if (!firstVotePlayerName || !secondVotePlayerName) {
      throw new DataServiceError(
        "Solo se puede votar a jugadores que participaron en ese partido.",
        "CONFIGURATION_ERROR",
      );
    }

    if (
      normalizeClubPlayerName(firstVotePlayerName) ===
      normalizeClubPlayerName(secondVotePlayerName)
    ) {
      throw new DataServiceError("Elegí dos jugadores distintos.", "CONFIGURATION_ERROR");
    }

    const firstVoteLookupKeys = buildPlayerLookupKeys(firstVotePlayerName);
    const secondVoteLookupKeys = buildPlayerLookupKeys(secondVotePlayerName);
    const shouldBlockSelfVote = (input.voterRole ?? "player") === "player";

    if (
      shouldBlockSelfVote &&
      (lookupSetsIntersect(voterLookupKeys, firstVoteLookupKeys) ||
        lookupSetsIntersect(voterLookupKeys, secondVoteLookupKeys))
    ) {
      throw new DataServiceError("No podés votarte a vos mismo.", "CONFIGURATION_ERROR");
    }

    const vote: PlayerOfMatchVote = {
      id: `${match.id}:${input.voterUserId}`,
      matchId: match.id,
      matchDate: match.date,
      rival: match.rival,
      voterUserId: input.voterUserId,
      voterPlayerId: input.voterPlayerId,
      voterRole: input.voterRole,
      voterName: input.voterName,
      firstVotePlayerName,
      secondVotePlayerName,
      createdAt: new Date().toISOString(),
    };
    try {
      await new AppRecordStore().insert("player-of-match-votes", vote.id, vote);
    } catch {
      throw new DataServiceError(
        "Ya registraste tu voto a este partido.",
        "CONFIGURATION_ERROR",
      );
    }
    invalidatePlayerOfMatchCache();
    return;
  }

  async updatePlayerOfMatchMatch(input: UpdatePlayerOfMatchMatchInput): Promise<void> {
    const [sheetMatches, fixtureMatches, overrides] = await Promise.all([
      this.readPlayerOfMatchMatches(),
      getLeagueClubMatchesForYear().catch(() => []),
      this.readPlayerOfMatchOverrides(),
    ]);
    const matches = applyPlayerOfMatchOverrides(
      mergePlayerOfMatchMatches(sheetMatches, fixtureMatches),
      overrides,
    );
    const match = matches.find((candidate) => candidate.id === input.matchId);
    if (!match)
      throw new DataServiceError(
        "No se encontró el partido para editar.",
        "CONFIGURATION_ERROR",
      );
    if (!isEditablePlayerOfMatchRecord(match) || input.sourceType !== "friendly")
      throw new DataServiceError(
        "Solo se pueden editar partidos amistosos cargados desde el formulario.",
        "CONFIGURATION_ERROR",
      );
    const players = uniquePlayerNames(input.players);
    if (players.length < 2)
      throw new DataServiceError(
        "Cargá al menos dos jugadores para habilitar la votación.",
        "CONFIGURATION_ERROR",
      );
    const override: PlayerOfMatchOverrideRecord = {
      matchId: input.matchId,
      date: input.date,
      rival: input.rival.trim(),
      sourceType: input.sourceType,
      players,
      updatedByUserId: input.updatedByUserId,
      updatedByName: input.updatedByName,
      updatedAt: new Date().toISOString(),
    };
    await new AppRecordStore().save(
      "player-of-match-overrides",
      override.matchId,
      override,
    );
    invalidatePlayerOfMatchCache();
    return;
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
    if (!inFinanceTransaction()) {
      await financeTransaction(() => this.upsertPaymentRecord(input));
      invalidateFeeCalculatorCache();
      invalidateDashboardCache();
      invalidateCashFlowCache();
      invalidatePremiumCache();
      return;
    }

    const store = new FinanceStore();
    const now = new Date().toISOString();
    const existing = (await store.list<PaymentRecord>("payments")).find(
      (p) => p.provider === input.provider && p.externalId === input.externalId,
    );
    const payment = mapRowsToPaymentRecords([
      paymentHeaders,
      buildPaymentWritableRow(paymentHeaders, input, now),
    ])[0];
    await store.save("payments", {
      ...payment,
      id: existing?.id || payment.id,
      createdAt: existing?.createdAt || payment.createdAt,
    });
    if (
      (input.status === "approved" || input.status === "paid") &&
      input.playerId &&
      input.period
    )
      await this.updatePlayerFeeStatus({
        playerId: input.playerId,
        period: input.period,
        status: "paid",
      });
    return;
  }

  private async readPlayerDirectoryRows() {
    const rows = await new DirectoryStore().list("players");
    return [
      playerDirectoryHeaders,
      ...rows.map((row) =>
        buildPlayerDirectoryWritableRow(playerDirectoryHeaders, row as never),
      ),
    ];
  }
  private async readTeamProfileRows() {
    const rows = await new DirectoryStore().list("teams");
    return [
      teamProfileHeaders,
      ...rows.map((row) => buildTeamProfileWritableRow(teamProfileHeaders, row as never)),
    ];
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

  private async upsertPlayerAttendanceSnapshot(snapshot: PlayerAttendanceSnapshotRecord) {
    return new MatchesStore().saveSnapshot(snapshot);
  }

  private async readPlayerOfMatchMatches(): Promise<MatchRecord[]> {
    return new MatchesStore().list();
  }

  private async readPlayerOfMatchVotes(): Promise<PlayerOfMatchVote[]> {
    return new AppRecordStore().list<PlayerOfMatchVote>("player-of-match-votes");
  }

  private async readPlayerOfMatchOverrides(): Promise<PlayerOfMatchOverrideRecord[]> {
    return new AppRecordStore().list<PlayerOfMatchOverrideRecord>(
      "player-of-match-overrides",
    );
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
  private async readFeeIncomeByPeriod(
    periods: string[],
    inputs?: FinanceCalculationInputs,
  ) {
    const uniquePeriods = Array.from(new Set(periods));
    // Read once and calculate the whole series in memory. Calling the public
    // per-month method concurrently queued hundreds of SQL reads; its fallback
    // converted failed reads into apparently valid zero-income months.
    const calculations = await this.buildFeeCalculatorDataForPeriods(
      uniquePeriods,
      undefined,
      inputs?.ledger,
      inputs,
    );
    return new Map(
      calculations.map((data) => {
        if (data.source.status === "error")
          throw new Error("CASHFLOW_CALCULATION_FAILED");
        return [data.period, calculateExpectedFeeIncomeForCashFlow(data)] as const;
      }),
    );
  }

  private async readFeeCalculatorOperatingCostTransactions(
    periods: string[],
    inputs?: FinanceCalculationInputs,
  ) {
    const targetPeriods = new Set(periods);
    const sourcePeriods = Array.from(
      new Set([...periods, ...periods.map(getPreviousPeriod)]),
    ).sort();
    const [{ costsRows, actualsRows, matchRows }, playersRows] = await Promise.all([
      inputs?.financialRows ?? this.readFeeCalculatorRows(),
      inputs?.playersRows ?? this.readPlayerDirectoryRows(),
    ]);
    const players = mapRowsToPlayers(playersRows);
    const costs = mapRowsToFeeCalculatorCosts(costsRows);
    const actuals = mapRowsToFeeCalculatorActuals(actualsRows);
    const matches = mapRowsToMatches(matchRows, players);
    const effectiveActuals = sourcePeriods.reduce(
      (mergedActuals, sourcePeriod) =>
        mergeInferredFeeCalculatorActuals(costs, mergedActuals, matches, sourcePeriod),
      actuals,
    );

    return buildFeeCalculatorOperatingCostCashFlowTransactions({
      costs,
      actuals: effectiveActuals,
      sourcePeriods,
      targetPeriods,
    });
  }
}
