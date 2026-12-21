import "server-only";

/** API de compatibilidad para importadores y pruebas. Los servicios usan los módulos de cada área. */
export { getCashFlowLedgerPeriods, addMonthsToPeriod } from "@/lib/cash-flow/periods";
export type { CashFlowTransactionRecord } from "@/types/dashboard";
export { buildCashFlowData } from "@/services/database/cash-flow/build-data";
export { buildFallbackCashFlowData } from "@/services/database/cash-flow/fallback";
export { calculateExpectedFeeIncomeForCashFlow } from "@/services/database/cash-flow/fee-income";
export { buildFeeCalculatorOperatingCostCashFlowTransactions } from "@/services/database/cash-flow/operating-expenses";
export { buildPlayerAttendanceSummary } from "@/services/database/player-of-match/attendance-summary";
export {
  isEditablePlayerOfMatchRecord,
  getPlayerOfMatchRecordIdSet,
  findPlayerOfMatchRecordById,
} from "@/services/database/player-of-match/match-identity";
export {
  playerMatchesLookup,
  buildPlayerLookupKeys,
  lookupSetsIntersect,
  createClubPlayerId,
  normalizeClubPlayerName,
} from "@/services/database/players/identity";
export { getCurrentPeriod, getPreviousPeriod } from "@/lib/fee-calculator/periods";
export { mergeInferredFeeCalculatorActuals } from "@/services/database/fee-calculator/infer-actuals";
export {
  calculatePlayerCostShare,
  isCostActiveForPeriod,
} from "@/services/database/fee-calculator/cost-share";
export { buildFeeCalculatorData } from "@/services/database/fee-calculator/build-calculator-data";
export type { FeeCalculatorPlayerStatusRecord } from "@/types/fee-calculator";
export { buildPlayerOfMatchData } from "@/services/database/player-of-match/build-data";
export { buildPlayerPhotoMap } from "@/services/database/player-of-match/player-photos";
export { isPlayerOfMatchVoteFromVoter } from "@/services/database/player-of-match/voter";
export { isPlayerOfMatchVotingOpen } from "@/services/database/player-of-match/voting-window";
export { countPlayerOfMatchWins } from "@/services/database/player-of-match/count-wins";
export type { PlayerRecord } from "@/types/players";
export type { MatchRecord } from "@/types/match-attendance";
export { normalizeTeamProfileInput } from "@/services/database/teams/normalize-team-input";
export {
  findMatchPlayerName,
  canonicalizeMatchRecordsPlayers,
  createMatchPlayerNameResolver,
  uniquePlayerNames,
} from "@/services/database/matches/player-names";
export { mapRowsToTeamProfiles } from "@/services/database/teams/parse-team-rows";
export {
  teamProfileHeaders,
  buildTeamProfileWritableRow,
} from "@/services/database/teams/team-rows";
export {
  matchStorageHeaders,
  buildMatchStorageRow,
} from "@/services/database/matches/match-rows";
export { normalizePlayerInput } from "@/services/database/players/normalize-player-input";
export {
  buildPlayerDirectoryWritableRow,
  playerDirectoryHeaders,
} from "@/services/database/players/player-rows";
export {
  mapRowsToPlayers,
  mapRowsToPlayerDirectoryItems,
} from "@/services/database/players/parse-player-rows";
export {
  revalidateClubTag,
  DEFAULT_CACHE_TTL_SECONDS,
  DEFAULT_PAYMENT_CACHE_TTL_SECONDS,
  invalidateDashboardCache,
  invalidateAccountCache,
  invalidatePremiumCache,
  invalidatePlayersCache,
  invalidateTeamsCache,
  invalidateFeeCalculatorCache,
  invalidateCashFlowCache,
  invalidatePlayerOfMatchCache,
  invalidateFixtureCache,
} from "@/services/database/records/shared/cache";
export { createId } from "@/services/database/records/shared/id";
export { normalizeDatabaseError } from "@/services/database/records/shared/database-error";
export {
  parseClubDateTime,
  formatClubFormTimestamp,
  getTodayIsoDate,
} from "@/services/database/records/shared/dates";
export { assertValidPeriod } from "@/services/database/records/shared/periods";
export {
  type AccountProfileRecord,
  buildAccountProfile,
  buildAccountProfileFromInput,
} from "@/services/database/records/accounts/profile";
export type { PlayerAttendanceSnapshotRecord } from "@/services/database/records/matches/snapshots";
export { mapRowsToMatches } from "@/services/database/records/matches/parse-rows";
export { mergePlayerOfMatchMatches } from "@/services/database/records/matches/merge-fixture";
export {
  type PlayerOfMatchOverrideRecord,
  applyPlayerOfMatchOverrides,
} from "@/services/database/records/matches/overrides";
export {
  getFixtureOverrideArrayInput,
  getFixtureOverrideScoreInput,
  applyFixtureMatchScheduleOverrides,
} from "@/services/database/records/matches/schedule";
export { buildCoachRecordsData } from "@/services/database/records/coach/report";
export type {
  FeeRecord,
  FeeCalculatorRows,
  FinanceCalculationInputs,
} from "@/services/database/records/fees/types";
export { financeImport } from "@/services/database/records/fees/import-payments";
export {
  HISTORICAL_EXPENSES_TITLE,
  mapClubExpenseRowsToPlayerCredits,
} from "@/services/database/records/fees/expense-credits";
export {
  feeCalculatorCostHeaders,
  mapRowsToFeeCalculatorCostRecords,
  mapRowsToFeeCalculatorCosts,
  activeCalculatorCosts,
  buildFeeCalculatorCostWritableRow,
} from "@/services/database/records/fees/cost-rows";
export { normalizeFeeCalculatorCostInput } from "@/services/database/records/fees/cost-input";
export {
  feeCalculatorActualHeaders,
  mapRowsToFeeCalculatorActuals,
  normalizeFeeCalculatorActualInput,
  buildFeeCalculatorActualWritableRow,
} from "@/services/database/records/fees/actuals";
export {
  feeCalculatorPlayerStatusHeaders,
  mapRowsToFeeCalculatorPlayerStatuses,
  normalizeFeeCalculatorPlayerStatusInput,
  buildFeeCalculatorPlayerStatusWritableRow,
} from "@/services/database/records/fees/player-status";
export {
  feeRefundPolicyHeaders,
  mapRowsToRefundPolicy,
  normalizeFeeRefundPolicyInput,
} from "@/services/database/records/fees/refund-policy";
export {
  paymentHeaders,
  mapRowsToPaymentRecords,
  buildPaymentWritableRow,
} from "@/services/database/records/payments/rows";
export { mapRowsToCashFlowTransactions } from "@/services/database/records/cash-flow/parse-rows";
export { normalizeCashFlowTransactionInput } from "@/services/database/records/cash-flow/normalize-input";
export { mapRowsToFundraisingBenefits } from "@/services/database/records/cash-flow/benefits";
export { buildPlayersExport } from "@/services/database/records/exports/players";
export { buildFeesExport } from "@/services/database/records/exports/fees";
export { buildIncomeExport } from "@/services/database/records/exports/income";
export { buildCashFlowExport } from "@/services/database/records/exports/cash-flow";
export {
  type DashboardRecords,
  buildDashboardData,
} from "@/services/database/records/dashboard/build-dashboard";
export { buildFallbackDashboardData } from "@/services/database/records/dashboard/fallback";
export { isDroppedPlayer } from "@/services/database/records/dashboard/player-activity";
export {
  buildPlayerFromFees,
  buildPlayerProfile,
} from "@/services/database/records/players/profile";
export {
  buildPlayerMonthMatchSummary,
  feePlayerCalculationMatchesLookup,
  feePlayerMatchSummaryMatchesLookup,
} from "@/services/database/records/players/month-matches";
export { directoryCodec } from "@/services/database/records/directory-codec";
export { financeCodec } from "@/services/database/records/finance-codec";
export { matchesCodec } from "@/services/database/records/matches-codec";
