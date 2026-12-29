import "server-only";
import { readPlayerDirectoryRows } from "@/services/database/players/read-directory-rows";
import { readFeeCalculatorRows } from "@/services/database/fee-calculator/read-rows";
import { readFundraisingLedger } from "@/services/database/cash-flow/read-ledger";
import type { FeeReaders } from "@/services/database/fee-calculator/read-inputs";
import type { AuthUser } from "@/types/auth";
import { getCachedAccountProfile } from "@/services/database/get-cached-account-profile";
import { loadAccountProfile } from "@/services/database/load-account-profile";
import {
  findAccountProfile,
  readAccountProfiles,
} from "@/services/database/accounts/read-profiles";
import { findPlayerRecordForUser } from "@/services/database/accounts/find-player";
import { getPlayerSportsProfile } from "@/services/database/player-of-match/get-sports-profile";
import { updateAccountProfile } from "@/services/database/accounts/update-profile";
import type {
  UpdateAccountProfileInput,
  UpdateAccountPasswordInput,
  CreateAccountUserInput,
  CreateFanAccountInput,
  AccountUser,
  AccountAuthOverride,
} from "@/types/account";
import { updateAccountPassword } from "@/services/database/accounts/update-password";
import {
  createAccountUser,
  createFanAccount,
} from "@/services/database/accounts/create-account";
import { getAccountUsers } from "@/services/database/accounts/list-users";
import {
  getAccountAuthOverride,
  getAccountAuthByUsername,
} from "@/services/database/accounts/auth-override";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";
import type {
  DashboardData,
  CashFlowData,
  UpsertCashFlowTransactionInput,
  UpdatePlayerFeeStatusInput,
} from "@/types/dashboard";
import { getDashboardDataForPeriods } from "@/services/database/dashboard/get-dashboard-periods";
import { getCashFlowData } from "@/services/database/cash-flow/get-cash-flow";
import {
  createPlayerQuotaExpense,
  getPlayerQuotaExpenses,
  updatePlayerQuotaExpense,
  deletePlayerQuotaExpense,
} from "@/services/database/cash-flow/player-expenses";
import type {
  CreatePlayerQuotaExpenseInput,
  PlayerQuotaExpense,
} from "@/types/player-expenses";
import { applyFundraisingBenefit } from "@/services/database/cash-flow/apply-benefit";
import type { ApplyFundraisingBenefitInput } from "@/types/fundraising";
import { runFinanceMutation } from "@/services/database/finance-mutation";
import { deleteFundraisingBenefit } from "@/services/database/cash-flow/reverse-benefit";
import {
  upsertCashFlowTransaction,
  deleteCashFlowTransaction,
} from "@/services/database/cash-flow/write-transaction";
import { getPlayersData } from "@/services/database/players/get-players-data";
import { upsertPlayer } from "@/services/database/players/upsert-player";
import type { UpsertPlayerInput } from "@/types/players";
import { replacePlayers } from "@/services/database/players/replace-players";
import { deletePlayer } from "@/services/database/players/delete-player";
import { getTeamsData } from "@/services/database/teams/get-teams-data";
import { upsertTeamProfile } from "@/services/database/teams/upsert-team-profile";
import type { UpsertTeamProfileInput } from "@/types/teams";
import { getFeeCalculatorData } from "@/services/database/fee-calculator/get-calculator";
import type {
  FeeCalculatorData,
  UpsertFeeCalculatorCostInput,
  UpdateFeeCalculatorActualInput,
  UpdateFeeCalculatorPlayerStatusInput,
  UpdateFeeRefundPolicyInput,
} from "@/types/fee-calculator";
import type {
  PlayerPaymentData,
  PlayerAccountStatement,
  RegisterPlayerPaymentInput,
  PaymentReceiptRecord,
} from "@/types/player-payment";
import { buildPaymentQuote } from "@/services/database/player-payment/build-payment-quote";
import { readFinanceCalculationInputs } from "@/services/database/player-payment/read-finance-inputs";
import { buildAccountStatement } from "@/services/database/player-payment/build-account-statement";
import { registerPayment } from "@/services/database/player-payment/register-payment";
import { getMatchAttendanceData } from "@/services/database/matches/get-match-attendance-data";
import { upsertMatchAttendance } from "@/services/database/matches/upsert-match-attendance";
import type { UpsertMatchAttendanceInput } from "@/types/match-attendance";
import { getCoachRecordsData } from "@/services/database/matches/get-coach-records";
import type { CoachRecordsData } from "@/types/coach-records";
import {
  upsertFeeCalculatorCost,
  deleteFeeCalculatorCost,
} from "@/services/database/fee-calculator/write-cost";
import { resetFeeCalculatorCosts } from "@/services/database/fee-calculator/reset-costs";
import { updateFeeCalculatorActual } from "@/services/database/fee-calculator/update-actual";
import { updateFeeCalculatorPlayerStatus } from "@/services/database/fee-calculator/update-player-status";
import { updateFeeRefundPolicy } from "@/services/database/fee-calculator/update-refund-policy";
import { getExportData } from "@/services/database/dashboard/get-export";
import type { ExportDataset, ExportData } from "@/types/export";
import { getPlayerProfile } from "@/services/database/players/get-player-profile";
import { saveFeeStatus } from "@/services/database/player-payment/save-fee-status";
import {
  getFixtureMatchScheduleOverrides,
  updateFixtureMatchSchedule,
} from "@/services/database/matches/fixture-schedule";
import type {
  FixtureMatchScheduleOverride,
  UpdateFixtureMatchScheduleInput,
} from "@/types/fixture";
import { getPlayerOfMatchData } from "@/services/database/player-of-match/get-voting-data";
import { submitPlayerOfMatchVote } from "@/services/database/player-of-match/submit-vote";
import type {
  SubmitPlayerOfMatchVoteInput,
  UpdatePlayerOfMatchMatchInput,
} from "@/types/player-of-match";
import { updatePlayerOfMatchMatch } from "@/services/database/player-of-match/update-friendly";
import {
  getEquipmentAssignments,
  createEquipmentAssignment,
  deleteEquipmentAssignment,
} from "@/services/database/equipment/assignments";
import type {
  EquipmentAssignment,
  CreateEquipmentAssignmentInput,
} from "@/types/equipment";
import type { UpsertPaymentRecordInput } from "@/types/premium";
import { saveProviderPayment } from "@/services/database/player-payment/save-provider-payment";

/** Punto de entrada para DatabaseService. Las reglas de cada operación viven en su módulo. */
export class ClubOperations {
  constructor(
    private readonly feeReaders: FeeReaders = {
      players: readPlayerDirectoryRows,
      rows: readFeeCalculatorRows,
      ledger: readFundraisingLedger,
    },
  ) {}

  getAccountProfile(user: AuthUser) {
    return getCachedAccountProfile(user, (accountUser) =>
      loadAccountProfile(accountUser, {
        findAccount: findAccountProfile,
        findPlayer: findPlayerRecordForUser,
        getPlayerSportsProfile: this.getPlayerSportsProfile.bind(this),
      }),
    );
  }

  updateAccountProfile(input: UpdateAccountProfileInput): Promise<void> {
    return updateAccountProfile(input);
  }

  updateAccountPassword(input: UpdateAccountPasswordInput): Promise<void> {
    return updateAccountPassword(input);
  }

  createAccountUser(input: CreateAccountUserInput): Promise<void> {
    return createAccountUser(input);
  }

  createFanAccount(input: CreateFanAccountInput): Promise<void> {
    return createFanAccount(input);
  }

  getAccountUsers(): Promise<AccountUser[]> {
    return getAccountUsers();
  }

  getAccountAuthOverride(
    userId: string,
    username: string,
  ): Promise<AccountAuthOverride | null> {
    return getAccountAuthOverride(userId, username);
  }

  getAccountAuthByUsername(username: string): Promise<AccountAuthOverride | null> {
    return getAccountAuthByUsername(username);
  }

  async getDashboardData(period = getCurrentPeriod()): Promise<DashboardData> {
    return (await this.getDashboardDataForPeriods([period]))[0];
  }

  getDashboardDataForPeriods(periods: string[]): Promise<DashboardData[]> {
    return getDashboardDataForPeriods(this.feeReaders, periods);
  }

  getCashFlowData(period = getCurrentPeriod()): Promise<CashFlowData> {
    return getCashFlowData(period);
  }

  createPlayerQuotaExpense(
    input: CreatePlayerQuotaExpenseInput,
    actor: { id: string; name: string },
  ): Promise<PlayerQuotaExpense> {
    return createPlayerQuotaExpense(input, actor);
  }

  getPlayerQuotaExpenses(): Promise<PlayerQuotaExpense[]> {
    return getPlayerQuotaExpenses();
  }

  updatePlayerQuotaExpense(
    id: string,
    input: CreatePlayerQuotaExpenseInput,
    actor: { id: string; name: string },
  ): Promise<PlayerQuotaExpense> {
    return updatePlayerQuotaExpense(id, input, actor);
  }

  deletePlayerQuotaExpense(id: string): Promise<void> {
    return deletePlayerQuotaExpense(id);
  }

  applyFundraisingBenefit(input: ApplyFundraisingBenefitInput): Promise<void> {
    return runFinanceMutation(() => applyFundraisingBenefit(input, this.feeReaders));
  }

  deleteFundraisingBenefit(applicationId: string): Promise<void> {
    return runFinanceMutation(() => deleteFundraisingBenefit(applicationId));
  }

  upsertCashFlowTransaction(input: UpsertCashFlowTransactionInput): Promise<void> {
    return runFinanceMutation(() => upsertCashFlowTransaction(input));
  }

  deleteCashFlowTransaction(transactionId: string): Promise<void> {
    return runFinanceMutation(() => deleteCashFlowTransaction(transactionId));
  }

  getPlayersData() {
    return getPlayersData(this.feeReaders.players);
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

  getFeeCalculatorData(period = getCurrentPeriod()): Promise<FeeCalculatorData> {
    return getFeeCalculatorData(this.feeReaders, period);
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

  getCoachRecordsData(period = getCurrentPeriod()): Promise<CoachRecordsData> {
    return getCoachRecordsData(period);
  }

  upsertFeeCalculatorCost(input: UpsertFeeCalculatorCostInput): Promise<void> {
    return runFinanceMutation(() => upsertFeeCalculatorCost(input));
  }

  deleteFeeCalculatorCost(costId: string): Promise<void> {
    return runFinanceMutation(() => deleteFeeCalculatorCost(costId));
  }

  resetFeeCalculatorCosts(): Promise<void> {
    return runFinanceMutation(() => resetFeeCalculatorCosts());
  }

  updateFeeCalculatorActual(input: UpdateFeeCalculatorActualInput): Promise<void> {
    return runFinanceMutation(() => updateFeeCalculatorActual(input));
  }

  updateFeeCalculatorPlayerStatus(
    input: UpdateFeeCalculatorPlayerStatusInput,
  ): Promise<void> {
    return runFinanceMutation(() => updateFeeCalculatorPlayerStatus(input));
  }

  updateFeeRefundPolicy(input: UpdateFeeRefundPolicyInput): Promise<void> {
    return runFinanceMutation(() => updateFeeRefundPolicy(input));
  }

  getExportData(dataset: ExportDataset): Promise<ExportData> {
    return getExportData(dataset);
  }

  getPlayerProfile(playerId: string, year = new Date().getFullYear()) {
    return getPlayerProfile(this.feeReaders, playerId, year);
  }

  async updatePlayerFeeStatus(input: UpdatePlayerFeeStatusInput) {
    return runFinanceMutation(() => saveFeeStatus(input, this.feeReaders.players));
  }

  getFixtureMatchScheduleOverrides(): Promise<FixtureMatchScheduleOverride[]> {
    return getFixtureMatchScheduleOverrides();
  }

  updateFixtureMatchSchedule(input: UpdateFixtureMatchScheduleInput) {
    return updateFixtureMatchSchedule(input);
  }

  private votingReaders() {
    return {
      accounts: readAccountProfiles,
      playerRows: this.feeReaders.players,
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

  getEquipmentAssignments(): Promise<EquipmentAssignment[]> {
    return getEquipmentAssignments();
  }

  createEquipmentAssignment(input: CreateEquipmentAssignmentInput): Promise<void> {
    return createEquipmentAssignment(input);
  }

  deleteEquipmentAssignment(assignmentId: string): Promise<void> {
    return deleteEquipmentAssignment(assignmentId);
  }

  async upsertPaymentRecord(input: UpsertPaymentRecordInput): Promise<void> {
    return runFinanceMutation(() =>
      saveProviderPayment(input, (fee) => this.updatePlayerFeeStatus(fee)),
    );
  }
}
