import "server-only";
import {
  buildPlayerAttendanceSummary,
  createEmptyPlayerAttendanceSummary,
  PLAYER_PROFILE_SEASON_START_DATE,
} from "@/services/database/player-of-match/attendance-summary";
import {
  getPlayerOfMatchSourceLabel,
  isEditablePlayerOfMatchRecord,
} from "@/services/database/player-of-match/match-identity";
import { playerMatchesLookup } from "@/services/database/players/identity";

import type { MatchRecord } from "@/types/match-attendance";
import { mapRowsToTeamProfiles } from "@/services/database/teams/parse-team-rows";
import {
  teamProfileHeaders,
  buildTeamProfileWritableRow,
} from "@/services/database/teams/team-rows";
import {
  canonicalizeMatchRecordsPlayers,
  createMatchPlayerNameResolver,
  uniquePlayerNames,
} from "@/services/database/matches/player-names";
import {
  matchStorageHeaders,
  buildMatchStorageRow,
} from "@/services/database/matches/match-rows";
import { sanitizeProfilePhotoDataUrl } from "@/lib/profile-photo";
import type { PlayerRecord } from "@/types/players";
import { parseDate, parseDateTime } from "@/services/database/record-dates";
import { parseMoney } from "@/services/database/record-money";
import {
  pickNumber,
  normalizeHeader,
  normalizeText,
  pick,
  rowsToRecords,
} from "@/services/database/record-fields";
import { normalizePlayerDirectoryStatus } from "@/services/database/players/player-status";
import {
  buildPlayerLookupKeys,
  lookupSetsIntersect,
  createClubPlayerId,
  normalizeClubPlayerName,
} from "@/services/database/players/identity";
import {
  buildPlayerDirectoryWritableRow,
  playerDirectoryHeaders,
} from "@/services/database/players/player-rows";
import {
  mapRowsToPlayers,
  mapRowsToPlayerDirectoryItems,
} from "@/services/database/players/parse-player-rows";

import type { PlayerSportsProfile } from "@/types/players";

import { getDefaultRefundPolicy } from "@/lib/fee-calculator/get-default-refund-policy";

import { CashFlowInputError } from "@/lib/cash-flow-errors";

import { inFinanceTransaction } from "@/services/database/finance-store";

import { buildFundraisingLedger, parseFundraisingAllocations } from "@/lib/fundraising";
import type { FundraisingBenefitApplication } from "@/types/fundraising";
import { unstable_expireTag } from "next/cache";

import { parseGoalCountMarker, stripGoalCountMarker } from "@/lib/fixture-goals";
import { getCompetitionStageLabel } from "@/lib/league-competition-label";
import { APP_TEAM_NAME } from "@/lib/league-fixture";

import { DataServiceError } from "@/services/data-service-error";

import type {
  AccountProfile,
  PlayerAttendanceSummary,
  UpdateAccountProfileInput,
} from "@/types/account";
import type { AuthUser } from "@/types/auth";
import type { CoachRecordMatch, CoachRecordsData } from "@/types/coach-records";
import type {
  AnnualComparisonPoint,
  CashFlowTransactionRecord,
  CashFlowScenario,
  CashFlowTransactionType,
  ChartDatum,
  DashboardData,
  DashboardMetric,
  DelinquencyTrendPoint,
  MonthlyCollectionPoint,
  PlayerFeeHistoryItem,
  PlayerLifecyclePoint,
  PlayerMonthMatchSummary,
  PlayerPaymentStatus,
  PlayerProfile,
  PlayerTableRow,
  PlayerYearMonth,
  UpsertCashFlowTransactionInput,
} from "@/types/dashboard";

import type { ExportColumn, ExportData, ExportDataset, ExportRow } from "@/types/export";
import type {
  FeeCalculatorActual,
  PlayerExpenseCredit,
  FeeCalculatorPlayerStatusRecord,
  FeeCalculatorCost,
  FeeCalculatorCostType,
  FeePlayerCalculation,
  FeePlayerMatchSummary,
  FeeRefundPolicyRule,
  UpdateFeeCalculatorActualInput,
  UpdateFeeCalculatorPlayerStatusInput,
  UpdateFeeRefundPolicyInput,
  UpsertFeeCalculatorCostInput,
} from "@/types/fee-calculator";
import type {
  FixtureMatchScheduleOverride,
  LeagueCompetitionKind,
  LeagueFixtureMatch,
  LeagueGoalEvent,
  LeagueMatchStatus,
  UpdateFixtureMatchScheduleInput,
} from "@/types/fixture";

import type {
  PaymentProvider,
  PaymentRecord,
  PaymentStatus,
  UpsertPaymentRecordInput,
} from "@/types/premium";

import { formatCurrency } from "@/lib/fee-calculator/format";
import { formatPeriodLabel, formatInteger } from "@/lib/cash-flow/format";
import { getLastPeriods, addMonthsToPeriod } from "@/lib/cash-flow/periods";
export { getCashFlowLedgerPeriods, addMonthsToPeriod } from "@/lib/cash-flow/periods";
export type { CashFlowTransactionRecord } from "@/types/dashboard";
export { buildCashFlowData } from "@/services/database/cash-flow/build-data";
export { buildFallbackCashFlowData } from "@/services/database/cash-flow/fallback";
export { calculateExpectedFeeIncomeForCashFlow } from "@/services/database/cash-flow/fee-income";
export { buildFeeCalculatorOperatingCostCashFlowTransactions } from "@/services/database/cash-flow/operating-expenses";
export {
  buildPlayerAttendanceSummary,
  isEditablePlayerOfMatchRecord,
  playerMatchesLookup,
};
import { getCurrentPeriod, getPreviousPeriod } from "@/lib/fee-calculator/periods";
export { getCurrentPeriod, getPreviousPeriod };
import { getAutoActualCostKind } from "@/lib/fee-calculator/actual-kind";
import {
  findActualUnitsForCost,
  findActualAmountForCost,
} from "@/services/database/fee-calculator/actual-lookup";
import { mergeInferredFeeCalculatorActuals } from "@/services/database/fee-calculator/infer-actuals";
export { mergeInferredFeeCalculatorActuals } from "@/services/database/fee-calculator/infer-actuals";
export { calculatePlayerCostShare } from "@/services/database/fee-calculator/cost-share";
import { isCostActiveForPeriod } from "@/services/database/fee-calculator/cost-share";
export { isCostActiveForPeriod } from "@/services/database/fee-calculator/cost-share";
export { buildFeeCalculatorData } from "@/services/database/fee-calculator/build-calculator-data";
export type { FeeCalculatorPlayerStatusRecord } from "@/types/fee-calculator";
export { buildPlayerOfMatchData } from "@/services/database/player-of-match/build-data";
export {
  getPlayerOfMatchRecordIdSet,
  findPlayerOfMatchRecordById,
} from "@/services/database/player-of-match/match-identity";
export { buildPlayerPhotoMap } from "@/services/database/player-of-match/player-photos";
export { isPlayerOfMatchVoteFromVoter } from "@/services/database/player-of-match/voter";
export { isPlayerOfMatchVotingOpen } from "@/services/database/player-of-match/voting-window";
export { countPlayerOfMatchWins } from "@/services/database/player-of-match/count-wins";
export type { PlayerRecord, MatchRecord };
export { normalizeTeamProfileInput } from "@/services/database/teams/normalize-team-input";
export { findMatchPlayerName } from "@/services/database/matches/player-names";
export {
  mapRowsToTeamProfiles,
  teamProfileHeaders,
  buildTeamProfileWritableRow,
  canonicalizeMatchRecordsPlayers,
  createMatchPlayerNameResolver,
  uniquePlayerNames,
  matchStorageHeaders,
  buildMatchStorageRow,
};
export { normalizePlayerInput } from "@/services/database/players/normalize-player-input";
export {
  buildPlayerLookupKeys,
  lookupSetsIntersect,
  createClubPlayerId,
  normalizeClubPlayerName,
  buildPlayerDirectoryWritableRow,
  playerDirectoryHeaders,
  mapRowsToPlayers,
  mapRowsToPlayerDirectoryItems,
};

export function revalidateClubTag(tag: string) {
  if (inFinanceTransaction()) return;
  try {
    unstable_expireTag(tag);
  } catch {
    // Scripts and tests may run without a Next cache store. A completed data
    // write must not fail just because its derived cache could not be expired.
  }
}

type FeeStatus = "paid" | "pending" | "overdue";

export interface FeeRecord {
  id: string;
  playerId: string;
  period: string;
  amount: number;
  status: FeeStatus;
  dueDate?: string;
  paidAt?: string;
}

export interface FeeCalculatorRows {
  costsRows: unknown[][];
  actualsRows: unknown[][];
  playerStatusRows: unknown[][];
  refundPolicyRows: unknown[][];
  matchRows: unknown[][];
  expenseRows: unknown[][];
}

export interface FinanceCalculationInputs {
  playersRows: unknown[][];
  financialRows: FeeCalculatorRows;
  ledger: ReturnType<typeof buildFundraisingLedger>;
  fees: FeeRecord[];
  account?: Pick<AccountProfile, "userId" | "username" | "playerId">;
  transactions?: CashFlowTransactionRecord[];
}

export interface PlayerOfMatchOverrideRecord {
  matchId: string;
  date: string;
  rival: string;
  sourceType: LeagueCompetitionKind;
  players: string[];
  updatedByUserId: string;
  updatedByName: string;
  updatedAt: string;
}

export interface AccountProfileRecord extends AccountProfile {
  passwordHash: string;
}

export interface PlayerAttendanceSnapshotRecord extends PlayerAttendanceSummary {
  id: string;
  playerId: string;
  playerName: string;
  updatedAt: string;
}

export interface DashboardRecords {
  players: PlayerRecord[];
  fees: FeeRecord[];
  message: string;
}

export const DEFAULT_CACHE_TTL_SECONDS = 300;

export const DEFAULT_PAYMENT_CACHE_TTL_SECONDS = 60;

export const HISTORICAL_EXPENSES_TITLE = "Gastos nueva guardia";

export const paymentHeaders = [
  "id",
  "provider",
  "external_id",
  "player_id",
  "player_name",
  "period",
  "amount",
  "currency",
  "status",
  "checkout_url",
  "created_at",
  "updated_at",
  "raw_event_type",
];

const cashFlowHeaders = [
  "id",
  "fecha",
  "periodo",
  "tipo",
  "concepto",
  "monto",
  "repite_mensual",
  "vigencia_desde",
  "vigencia_hasta",
  "notas",
  "escenario",
  "activo",
  "creado_en",
  "actualizado_en",
  "tipo_ingreso",
  "participantes",
  "reparto_recaudacion",
];

export const feeCalculatorCostHeaders = [
  "id",
  "nombre",
  "tipo",
  "vigencia_desde",
  "vigencia_hasta",
  "monto",
  "repite_mensual",
  "dividir_entre",
  "jugadores_asignados",
  "cantidad_estimada",
  "notas",
  "activo",
  "creado_en",
  "actualizado_en",
];

export const feeCalculatorActualHeaders = [
  "id",
  "costo_id",
  "periodo",
  "cantidad_real",
  "monto_real",
  "notas",
  "actualizado_en",
];

export const feeCalculatorPlayerStatusHeaders = [
  "id",
  "jugador_id",
  "jugador",
  "periodo",
  "estado",
  "notas",
  "actualizado_en",
];

export const feeRefundPolicyHeaders = ["desde", "hasta", "devolucion"];

const accountProfileHeaders = [
  "player_id",
  "user_id",
  "username",
  "rol",
  "nombre",
  "fecha_nacimiento",
  "email",
  "telefono",
  "foto_perfil",
  "password_hash",
  "password_actualizado_en",
  "actualizado_en",
];

const COACH_RECORDS_EMAIL_TO =
  process.env.COACH_RECORDS_EMAIL_TO ?? "lanuevaguardia12@gmail.com";

const COACH_RECORDS_EMAIL_CC = parseCommaSeparatedValues(
  process.env.COACH_RECORDS_EMAIL_CC,
);

function parseCommaSeparatedValues(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function mapRowsToAccountProfiles(rows: unknown[][]): AccountProfileRecord[] {
  return rowsToRecords(rows).flatMap((record): AccountProfileRecord[] => {
    const userId = pick(record, ["user_id", "usuario_id"]);
    const username = pick(record, ["username", "usuario"]);

    if (!userId || !username) {
      return [];
    }

    return [
      {
        userId,
        username,
        memberNumber: pickNumber(record, ["member_number"]),
        role: normalizeRoleValue(pick(record, ["rol", "role"])),
        playerId: pick(record, ["player_id", "jugador_id"]),
        name: pick(record, ["nombre", "name"]),
        birthDate:
          parseDate(pick(record, ["fecha_nacimiento", "birth_date", "nacimiento"])) ?? "",
        email: pick(record, ["email", "correo", "mail"]),
        phone: pick(record, ["telefono", "phone", "whatsapp", "celular"]),
        profilePhotoDataUrl: sanitizeProfilePhotoDataUrl(
          pick(record, ["foto_perfil", "profile_photo", "profile_photo_data_url"]),
        ),
        passwordHash: pick(record, ["password_hash", "hash_password"]),
        passwordUpdatedAt:
          parseDateTime(
            pick(record, ["password_actualizado_en", "password_updated_at"]),
          ) ?? "",
        updatedAt: parseDateTime(pick(record, ["actualizado_en", "updated_at"])) ?? "",
      },
    ];
  });
}

function mapRowsToPlayerAttendanceSnapshots(
  rows: unknown[][],
): PlayerAttendanceSnapshotRecord[] {
  return rowsToRecords(rows)
    .map((record) => {
      const playerId = pick(record, ["jugador_id", "player_id", "id_jugador"]);
      const seasonYear = Number(pick(record, ["temporada", "season_year", "year"]));

      if (!playerId || !Number.isFinite(seasonYear)) {
        return null;
      }

      return {
        id: pick(record, ["id", "snapshot_id"]) || `attendance-${seasonYear}-${playerId}`,
        playerId,
        playerName: pick(record, ["jugador", "player", "nombre"]),
        seasonYear,
        seasonStartDate:
          parseDate(pick(record, ["fecha_inicio", "season_start_date"])) ||
          PLAYER_PROFILE_SEASON_START_DATE,
        totalMatches: parseNumericValue(
          pick(record, ["partidos_totales", "total_matches", "matches"]),
        ),
        attendedMatches: parseNumericValue(
          pick(record, ["partidos_asistidos", "attended_matches", "presentes"]),
        ),
        attendanceRate:
          Number(
            String(
              pick(record, ["porcentaje_asistencia", "attendance_rate", "attendance"]),
            ).replace(",", "."),
          ) || 0,
        bestStreak: parseNumericValue(
          pick(record, ["mejor_racha", "best_streak", "racha_historica", "record_racha"]),
        ),
        currentStreak: parseNumericValue(
          pick(record, ["racha_actual", "current_streak", "streak"]),
        ),
        lastAttendanceDate:
          parseDate(pick(record, ["ultima_asistencia_fecha", "last_attendance_date"])) ||
          "",
        lastAttendanceRival: pick(record, [
          "ultima_asistencia_rival",
          "last_attendance_rival",
        ]),
        calculatedAt:
          parseDateTime(pick(record, ["calculado_en", "calculated_at"])) ?? "",
        updatedAt: parseDateTime(pick(record, ["actualizado_en", "updated_at"])) ?? "",
      } satisfies PlayerAttendanceSnapshotRecord;
    })
    .filter((snapshot): snapshot is PlayerAttendanceSnapshotRecord => Boolean(snapshot));
}

export function buildAccountProfile(
  user: AuthUser,
  account?: AccountProfileRecord,
  player?: PlayerRecord | null,
  attendance?: PlayerAttendanceSummary,
  sports?: PlayerSportsProfile,
): AccountProfile {
  return {
    userId: user.id,
    username: user.username,
    role: user.role,
    memberNumber: account?.memberNumber,
    name: account?.name || player?.name || user.name,
    birthDate: account?.birthDate || player?.birthDate || "",
    email: account?.email ?? "",
    phone: account?.phone || player?.phone || "",
    profilePhotoDataUrl:
      sanitizeProfilePhotoDataUrl(account?.profilePhotoDataUrl) ||
      player?.profilePhotoDataUrl ||
      "",
    player: player
      ? {
          id: player.id,
          name: player.name,
          birthDate: player.birthDate,
          category: player.category,
          dni: player.dni,
          preferredFoot: player.preferredFoot,
          jerseyNumber: player.jerseyNumber,
          position: player.position,
          secondPosition: player.secondPosition,
          status: player.status,
          mvpWins: sports?.mvps,
          goals: sports?.goals,
          attendance: attendance ?? createEmptyPlayerAttendanceSummary(),
        }
      : undefined,
    updatedAt: account?.updatedAt ?? "",
    passwordUpdatedAt: account?.passwordUpdatedAt ?? "",
  };
}

export function buildAccountProfileFromInput(
  input: UpdateAccountProfileInput,
  existing?: AccountProfileRecord,
): AccountProfileRecord {
  return {
    userId: input.userId,
    username: input.username,
    role: input.role,
    playerId: input.playerId ?? existing?.playerId,
    name: input.name.trim(),
    birthDate: input.birthDate?.trim() ?? existing?.birthDate ?? "",
    email: input.email?.trim() ?? "",
    phone: input.phone?.trim() ?? "",
    profilePhotoDataUrl: sanitizeProfilePhotoDataUrl(input.profilePhotoDataUrl),
    passwordHash: existing?.passwordHash ?? "",
    passwordUpdatedAt: existing?.passwordUpdatedAt ?? "",
    updatedAt: new Date().toISOString(),
  };
}

function buildAccountProfileWritableRow(
  headers: string[],
  profile: AccountProfileRecord,
) {
  const values: Record<string, string> = {
    actualizado_en: profile.updatedAt,
    birth_date: profile.birthDate,
    email: profile.email,
    fecha_nacimiento: profile.birthDate,
    foto_perfil: profile.profilePhotoDataUrl,
    member_number: profile.memberNumber?.toString() ?? "",
    nombre: profile.name,
    password_actualizado_en: profile.passwordUpdatedAt,
    password_hash: profile.passwordHash,
    player_id: profile.playerId ?? "",
    phone: profile.phone,
    profile_photo: profile.profilePhotoDataUrl,
    profile_photo_data_url: profile.profilePhotoDataUrl,
    rol: profile.role,
    role: profile.role,
    telefono: profile.phone,
    updated_at: profile.updatedAt,
    user_id: profile.userId,
    username: profile.username,
    usuario: profile.username,
    usuario_id: profile.userId,
  };

  return headers.map((header) => values[normalizeHeader(header)] ?? "");
}

function normalizeRoleValue(value: string): AuthUser["role"] {
  return value === "admin" ||
    value === "treasurer" ||
    value === "coach" ||
    value === "player" ||
    value === "fan"
    ? value
    : "player";
}

function mapRowsToFees(rows: unknown[][]): FeeRecord[] {
  const today = new Date();

  return rowsToRecords(rows).map((record, index) => {
    const dueDate = parseDate(
      pick(record, ["vencimiento", "fecha_vencimiento", "due_date", "vence"]),
    );
    const paidAt = parseDate(
      pick(record, ["fecha_pago", "pagado_el", "paid_at", "payment_date"]),
    );
    const rawStatus = pick(record, ["estado", "status"]);
    const status = normalizeFeeStatus(rawStatus, dueDate, today);
    const period =
      normalizePeriod(pick(record, ["periodo", "period", "mes"])) ??
      getPeriodFromDate(paidAt) ??
      getPeriodFromDate(dueDate) ??
      getCurrentPeriod();

    return {
      id: pick(record, ["id", "cuota_id", "fee_id"]) || `fee-${index + 1}`,
      playerId:
        pick(record, [
          "jugador_id",
          "id_jugador",
          "player_id",
          "socio_id",
          "id_socio",
          "id",
        ]) || `player-${index + 1}`,
      period,
      amount: parseMoney(pick(record, ["monto", "importe", "amount", "valor"])),
      status,
      dueDate,
      paidAt,
    };
  });
}

export function mapRowsToCashFlowTransactions(
  rows: unknown[][],
  includeInactive = false,
): CashFlowTransactionRecord[] {
  return rowsToRecords(rows)
    .map((record, index): CashFlowTransactionRecord | null => {
      const date = parseDate(pick(record, ["fecha", "date", "dia", "day"]));
      const rawAmount = parseMoney(
        pick(record, ["monto", "importe", "amount", "valor", "total"]),
      );
      const type = normalizeCashFlowType(
        pick(record, ["tipo", "type", "movimiento", "clase"]),
        rawAmount,
      );
      const amount = Math.abs(rawAmount);
      const period =
        normalizePeriod(pick(record, ["periodo", "period", "mes"])) ??
        getPeriodFromDate(date) ??
        getCurrentPeriod();
      const startPeriod =
        normalizePeriod(
          pick(record, ["vigencia_desde", "desde", "start_period", "periodo_desde"]),
        ) ?? period;
      const rawEndPeriod =
        normalizePeriod(
          pick(record, ["vigencia_hasta", "hasta", "end_period", "periodo_hasta"]),
        ) ?? startPeriod;
      const endPeriod = rawEndPeriod < startPeriod ? startPeriod : rawEndPeriod;
      const repeatsMonthly = parseLooseBoolean(
        pick(record, ["repite_mensual", "repite", "mensual", "recurrente"]),
        false,
      );
      const active = parseLooseBoolean(pick(record, ["activo", "active"]), true);
      const scenario = normalizeCashFlowScenario(
        pick(record, ["escenario", "scenario", "tipo_escenario"]),
      );

      if (!includeInactive && (amount === 0 || !active)) {
        return null;
      }

      const fundraisingAllocations = parseFundraisingAllocations(
        pick(record, ["reparto_recaudacion"]),
      );
      return {
        id:
          pick(record, ["id", "movimiento_id", "transaction_id", "cash_flow_id"]) ||
          `cash-flow-${index + 1}`,
        date,
        period,
        type,
        concept:
          pick(record, [
            "concepto",
            "descripcion",
            "description",
            "detalle",
            "categoria",
            "category",
          ]) || "-",
        amount,
        repeatsMonthly,
        startPeriod,
        endPeriod: repeatsMonthly ? endPeriod : period,
        notes: pick(record, ["notas", "notes", "observaciones"]),
        active,
        source: "manual",
        scenario,
        incomeKind:
          pick(record, ["tipo_ingreso"]) === "fundraising" ? "fundraising" : "general",

        participantPlayerIds: fundraisingAllocations.map((item) => item.playerId),
        fundraisingAllocations,
        createdAt:
          parseDateTime(pick(record, ["creado_en", "created_at", "created"])) ??
          new Date().toISOString(),
        updatedAt:
          parseDateTime(
            pick(record, ["actualizado_en", "updated_at", "updated", "modificado"]),
          ) ?? new Date().toISOString(),
      };
    })
    .filter((transaction): transaction is CashFlowTransactionRecord =>
      Boolean(transaction),
    );
}

function mapClubPaymentsByPlayerPeriod(rows: unknown[][]) {
  const payments = new Map<string, string>();

  for (const record of rowsToRecords(rows)) {
    const name = pick(record, [
      "nombren_del_jugador",
      "nombre_del_jugador",
      "nombre_jugador",
      "nombre_y_apellido",
      "jugador",
      "nombre",
      "player",
    ]);
    const year = Number(pick(record, ["ano", "anio", "year", "ano_vigente"]));
    const month = monthNameToNumber(
      pick(record, [
        "mes",
        "mes_vigente",
        "mes_de_la_cuota",
        "mes_cuota",
        "mes_pago",
        "month",
      ]),
    );
    const paidAt =
      parseClubDateTime(pick(record, ["marca_temporal", "timestamp", "fecha"])) ??
      getTodayIsoDate();

    if (!name || !Number.isFinite(year) || !month) {
      continue;
    }

    const period = `${year}-${String(month).padStart(2, "0")}`;
    payments.set(`${normalizeClubPlayerName(name)}:${period}`, paidAt);
  }

  return payments;
}

function mapFormResponsesToPaidFees(
  players: PlayerRecord[],
  rows: unknown[][],
): FeeRecord[] {
  const paymentsByPlayerPeriod = mapClubPaymentsByPlayerPeriod(rows);
  const playersByName = new Map(
    players.map((player) => [normalizeClubPlayerName(player.name), player]),
  );

  return Array.from(paymentsByPlayerPeriod.entries()).flatMap(([key, paidAt]) => {
    const [normalizedName, period] = key.split(":");
    const player = playersByName.get(normalizedName);

    if (!player || !period) {
      return [];
    }

    return {
      id: `form-payment-${player.id}-${period}`,
      playerId: player.id,
      period,
      amount: 0,
      status: "paid",
      dueDate: `${period}-10`,
      paidAt,
    } satisfies FeeRecord;
  });
}

function mergeFeeRecords(primaryFees: FeeRecord[], paymentFees: FeeRecord[]) {
  const feesByKey = new Map<string, FeeRecord>();

  primaryFees.forEach((fee) => {
    feesByKey.set(`${fee.playerId}:${fee.period}`, fee);
  });

  paymentFees.forEach((paymentFee) => {
    const key = `${paymentFee.playerId}:${paymentFee.period}`;
    const existing = feesByKey.get(key);

    feesByKey.set(key, {
      ...existing,
      ...paymentFee,
      amount: Math.max(existing?.amount ?? 0, paymentFee.amount),
      status: "paid",
      paidAt: paymentFee.paidAt || existing?.paidAt,
    });
  });

  return Array.from(feesByKey.values());
}

export function mapRowsToFeeCalculatorCostRecords(
  rows: unknown[][],
): FeeCalculatorCost[] {
  return rowsToRecords(rows).map((record, index) => {
    const startPeriod =
      normalizePeriod(
        pick(record, ["vigencia_desde", "desde", "periodo_desde", "start_period"]),
      ) ?? getCurrentPeriod();
    const name =
      pick(record, ["nombre", "name", "costo", "concepto"]) || `Costo ${index + 1}`;

    return {
      id: pick(record, ["id", "costo_id", "cost_id"]) || `cost-${index + 1}`,
      name,
      type: normalizeFeeCalculatorCostType(pick(record, ["tipo", "type"])),
      startPeriod,
      endPeriod: startPeriod,
      amount: Math.max(
        parseMoney(pick(record, ["monto", "importe", "amount", "valor"])),
        0,
      ),
      repeatsMonthly: false,
      splitBetween: Math.max(
        Math.round(
          parseMoney(
            pick(record, ["dividir_entre", "personas", "split_between", "jugadores"]),
          ),
        ),
        1,
      ),
      assignedPlayerIds: parseAssignedPlayerIds(
        pick(record, [
          "jugadores_asignados",
          "assigned_player_ids",
          "jugadores_del_costo",
          "aplica_a",
        ]),
      ),
      forecastUnits: Math.max(
        parseMoney(
          pick(record, [
            "cantidad_estimada",
            "canchas_estimadas",
            "forecast_units",
            "cantidad",
          ]),
        ) || 1,
        0,
      ),
      notes: pick(record, ["notas", "notes", "observaciones", "detalle"]),
      active: parseLooseBoolean(pick(record, ["activo", "active"]), true),
      createdAt:
        parseDateTime(pick(record, ["creado_en", "created_at", "created"])) ??
        new Date().toISOString(),
      updatedAt:
        parseDateTime(
          pick(record, ["actualizado_en", "updated_at", "updated", "modificado"]),
        ) ?? new Date().toISOString(),
    } satisfies FeeCalculatorCost;
  });
}

export function mapRowsToFeeCalculatorCosts(rows: unknown[][]): FeeCalculatorCost[] {
  return activeCalculatorCosts(mapRowsToFeeCalculatorCostRecords(rows));
}

/** Ordena los costos vigentes sin modificar el historial de costos inactivos. */
export function activeCalculatorCosts(records: FeeCalculatorCost[]) {
  return records
    .filter((cost) => cost.active)
    .sort((left, right) => {
      const periodComparison = left.startPeriod.localeCompare(right.startPeriod);

      if (periodComparison !== 0) {
        return periodComparison;
      }

      return left.createdAt.localeCompare(right.createdAt);
    });
}

export function mapRowsToFeeCalculatorActuals(rows: unknown[][]): FeeCalculatorActual[] {
  return rowsToRecords(rows)
    .map((record, index) => {
      const period =
        normalizePeriod(pick(record, ["periodo", "period", "mes"])) ?? getCurrentPeriod();
      const costId = pick(record, ["costo_id", "cost_id", "id_costo"]);
      const actualAmountValue = pick(record, [
        "monto_real",
        "importe_real",
        "actual_amount",
        "total_real",
        "monto_pagado",
      ]);

      if (!costId) {
        return null;
      }

      const actual: FeeCalculatorActual = {
        id: pick(record, ["id", "real_id", "actual_id"]) || `actual-${index + 1}`,
        costId,
        period,
        actualUnits: Math.max(
          parseMoney(
            pick(record, ["cantidad_real", "canchas_reales", "actual_units", "cantidad"]),
          ),
          0,
        ),
        notes: pick(record, ["notas", "notes", "observaciones"]),
        updatedAt:
          parseDateTime(
            pick(record, ["actualizado_en", "updated_at", "updated", "modificado"]),
          ) ?? new Date().toISOString(),
      };

      if (actualAmountValue) {
        actual.actualAmount = Math.max(parseMoney(actualAmountValue), 0);
      }

      return actual;
    })
    .filter((actual): actual is FeeCalculatorActual => Boolean(actual));
}

export function mapRowsToFeeCalculatorPlayerStatuses(
  rows: unknown[][],
): FeeCalculatorPlayerStatusRecord[] {
  return rowsToRecords(rows)
    .map((record, index) => {
      const playerName = pick(record, [
        "jugador",
        "nombre",
        "nombre_y_apellido",
        "name",
        "player",
      ]);
      const playerId =
        pick(record, ["jugador_id", "player_id", "id_jugador"]) ||
        createClubPlayerId(playerName);
      const period = normalizePeriod(pick(record, ["periodo", "period", "mes"]));

      if (!playerId || !period) {
        return null;
      }

      return {
        id:
          pick(record, ["id", "estado_id", "status_id"]) || `player-status-${index + 1}`,
        playerId,
        playerName,
        period,
        status: normalizePlayerDirectoryStatus(pick(record, ["estado", "status"])),
        notes: pick(record, ["notas", "notes", "observaciones"]),
        updatedAt:
          parseDateTime(
            pick(record, ["actualizado_en", "updated_at", "updated", "modificado"]),
          ) ?? new Date().toISOString(),
      } satisfies FeeCalculatorPlayerStatusRecord;
    })
    .filter((status): status is FeeCalculatorPlayerStatusRecord => status !== null);
}

export function mapRowsToRefundPolicy(rows: unknown[][]): FeeRefundPolicyRule[] {
  const rules = rowsToRecords(rows)
    .map((record) => {
      const fromPercent = parsePercentValue(pick(record, ["desde", "from"]));
      const toPercent = parsePercentValue(pick(record, ["hasta", "to"]));
      const refundPercent = parsePercentValue(
        pick(record, ["devolucion", "devolucion_", "refund", "porcentaje"]),
      );

      if (
        !Number.isFinite(fromPercent) ||
        !Number.isFinite(toPercent) ||
        !Number.isFinite(refundPercent)
      ) {
        return null;
      }

      return {
        fromPercent,
        toPercent,
        refundPercent,
      } satisfies FeeRefundPolicyRule;
    })
    .filter((rule): rule is FeeRefundPolicyRule => Boolean(rule))
    .sort((left, right) => left.fromPercent - right.fromPercent);

  return rules.length > 0 ? rules : getDefaultRefundPolicy();
}

export function mapRowsToMatches(
  rows: unknown[][],
  playerRecords: PlayerRecord[] = [],
): MatchRecord[] {
  const matchesByKey = new Map<string, MatchRecord>();
  const resolvePlayerName = createMatchPlayerNameResolver(playerRecords);

  for (const record of rowsToRecords(rows)) {
    const date = parseClubDateTime(
      pick(record, [
        "fecha",
        "fecha_partido",
        "fecha_del_partido",
        "fecha_y_hora",
        "fecha_hora",
        "date",
        "dia",
        "dia_partido",
        "dia_del_partido",
      ]),
    );
    const loadedAt =
      parseClubDateTime(
        pick(record, [
          "marca_temporal",
          "timestamp",
          "created_at",
          "creado_en",
          "fecha_carga",
        ]),
      ) ?? date;
    const rival = pick(record, ["rival", "oponente", "contrario"]) || "Rival";
    const sourceType = parsePlayerOfMatchCompetition(
      pick(record, [
        "competencia",
        "competition",
        "tipo_competencia",
        "tipo_de_competencia",
        "torneo_copa_amistoso",
        "tipo",
      ]),
    );
    const venue = pick(record, [
      "local_visitante",
      "local_o_visitante",
      "condicion",
      "sede",
      "venue",
    ]);
    const coachAttended = parseLooseBoolean(
      pick(record, [
        "asistio_joaco",
        "asistio_joaco_",
        "asistencia_joaco",
        "joaco",
        "dt",
      ]),
    );
    const rawPlayers = pick(record, [
      "jugadores_que_ingresaron",
      "jugadores_que_jugaron",
      "jugadores_que_jugaron_el_partido",
      "jugadores_que_asistieron",
      "jugadores_presentes",
      "jugadores_del_partido",
      "jugadores",
      "presentes",
      "players",
      "ingresaron",
      "jugaron",
      "asistieron",
    ]);
    const matchPlayers = splitPlayerNames(rawPlayers).map(resolvePlayerName);

    if (!date || matchPlayers.length === 0) {
      continue;
    }

    const rawId = pick(record, ["id", "partido_id", "match_id"]);
    const match: MatchRecord = {
      id: rawId || createMatchId(date, rival),
      date,
      period: getPeriodFromDate(date) ?? getCurrentPeriod(),
      rival,
      players: uniquePlayerNames(matchPlayers),
      venue,
      coachAttended,
      loadedAt: loadedAt ?? date,
    };

    if (sourceType) {
      match.sourceType = sourceType;
    }

    const key = createMatchMergeKey(match);
    const existing = matchesByKey.get(key);

    matchesByKey.set(key, existing ? mergeMatchRecords(existing, match) : match);
  }

  return [...matchesByKey.values()].sort((left, right) =>
    left.date.localeCompare(right.date),
  );
}

function createMatchMergeKey(match: MatchRecord) {
  return [
    match.date,
    normalizeClubPlayerName(match.rival),
    match.sourceType ?? "sin-competencia",
  ].join("|");
}

function mergeMatchRecords(left: MatchRecord, right: MatchRecord): MatchRecord {
  return {
    ...left,
    coachAttended: left.coachAttended || right.coachAttended,
    loadedAt: getEarliestMatchTimestamp(left.loadedAt, right.loadedAt),
    players: uniquePlayerNames([...left.players, ...right.players]),
    venue: left.venue || right.venue,
  };
}

function getEarliestMatchTimestamp(left: string, right: string) {
  const leftTime = new Date(left).getTime();
  const rightTime = new Date(right).getTime();

  if (Number.isNaN(leftTime)) {
    return right;
  }

  if (Number.isNaN(rightTime)) {
    return left;
  }

  return leftTime <= rightTime ? left : right;
}

export function mergePlayerOfMatchMatches(
  sheetMatches: MatchRecord[],
  fixtureMatches: LeagueFixtureMatch[],
) {
  const matchedSheetIds = new Set<string>();
  const officialMatches = fixtureMatches
    .filter((match) => match.dateIso && match.isClubMatch && !match.involvesBye)
    .map((fixtureMatch) => {
      const sheetMatch = findSheetMatchForFixture(
        sheetMatches,
        fixtureMatch,
        matchedSheetIds,
      );

      if (sheetMatch) {
        matchedSheetIds.add(sheetMatch.id);
      }

      const rival = getFixtureRival(fixtureMatch);
      const date = fixtureMatch.dateIso ?? sheetMatch?.date ?? "";
      const stableMatchId = createFixturePlayerOfMatchId(fixtureMatch);
      const legacyIds = Array.from(
        new Set([sheetMatch?.id].filter((id): id is string => Boolean(id))),
      );

      return {
        id: stableMatchId,
        legacyIds: legacyIds.filter((legacyId) => legacyId !== stableMatchId),
        date,
        period: getPeriodFromDate(date) ?? getCurrentPeriod(),
        rival,
        sourceType: fixtureMatch.competitionKind,
        sourceLabel:
          getCompetitionStageLabel(
            fixtureMatch.competitionName,
            fixtureMatch.categoryName,
          ) ?? getPlayerOfMatchSourceLabel(fixtureMatch.competitionKind),
        resultLabel: getFixtureResultLabel(fixtureMatch),
        canEdit: false,
        localTeam: fixtureMatch.localTeam,
        visitorTeam: fixtureMatch.visitorTeam,
        players: sheetMatch?.players ?? [],
        venue: sheetMatch?.venue ?? "",
        coachAttended: sheetMatch?.coachAttended ?? false,
        loadedAt: sheetMatch?.loadedAt ?? date,
      } satisfies MatchRecord;
    });
  const formOnlyMatches = sheetMatches
    .filter((match) => !matchedSheetIds.has(match.id))
    .map((match) => enrichFormOnlyPlayerOfMatch(match));

  return [...officialMatches, ...formOnlyMatches].sort((left, right) =>
    left.date.localeCompare(right.date),
  );
}

function findSheetMatchForFixture(
  sheetMatches: MatchRecord[],
  fixtureMatch: LeagueFixtureMatch,
  matchedSheetIds: Set<string>,
) {
  const date = fixtureMatch.dateIso;

  if (!date) {
    return undefined;
  }

  const fixtureRivalKey = normalizeClubPlayerName(getFixtureRival(fixtureMatch));
  const candidates = sheetMatches.filter(
    (match) =>
      match.date === date &&
      !matchedSheetIds.has(match.id) &&
      !isFriendlyMatchRecord(match) &&
      isCompatiblePlayerOfMatchCompetition(match, fixtureMatch.competitionKind),
  );
  const exactMatch = candidates.find((match) =>
    areComparableRivals(normalizeClubPlayerName(match.rival), fixtureRivalKey),
  );

  return exactMatch ?? (candidates.length === 1 ? candidates[0] : undefined);
}

function enrichFormOnlyPlayerOfMatch(match: MatchRecord): MatchRecord {
  const sourceType: LeagueCompetitionKind =
    match.sourceType ?? (isFriendlyMatchRecord(match) ? "friendly" : "league");
  const rival = sourceType === "friendly" ? cleanFriendlyRival(match.rival) : match.rival;

  return {
    ...match,
    rival,
    sourceType,
    sourceLabel: getPlayerOfMatchSourceLabel(sourceType),
    resultLabel:
      match.resultLabel ??
      (sourceType === "friendly" ? "Sin resultado oficial" : "Pendiente"),
    canEdit: sourceType === "friendly",
  };
}

function isFriendlyMatchRecord(match: MatchRecord) {
  return (
    match.sourceType === "friendly" ||
    /^amistoso\b/i.test(removeFriendlyAccents(match.rival))
  );
}

function isCompatiblePlayerOfMatchCompetition(
  match: MatchRecord,
  fixtureCompetitionKind: LeagueCompetitionKind,
) {
  return !match.sourceType || match.sourceType === fixtureCompetitionKind;
}

function parsePlayerOfMatchCompetition(value: string): LeagueCompetitionKind | undefined {
  const normalized = normalizeText(value);

  if (!normalized) {
    return undefined;
  }

  if (normalized.includes("amistoso") || normalized === "friendly") {
    return "friendly";
  }

  if (normalized.includes("copa") || normalized === "cup") {
    return "cup";
  }

  if (
    normalized.includes("torneo") ||
    normalized.includes("liga") ||
    normalized === "league"
  ) {
    return "league";
  }

  return undefined;
}

export function applyPlayerOfMatchOverrides(
  matches: MatchRecord[],
  overrides: PlayerOfMatchOverrideRecord[],
) {
  if (overrides.length === 0) {
    return matches;
  }

  const overridesByMatchId = new Map(
    overrides.map((override) => [override.matchId, override]),
  );

  return matches
    .map((match) => {
      const override = overridesByMatchId.get(match.id);

      if (!override || !isEditablePlayerOfMatchRecord(match)) {
        return match;
      }

      return {
        ...match,
        date: override.date,
        period: getPeriodFromDate(override.date) ?? match.period,
        rival: cleanFriendlyRival(override.rival),
        sourceType: "friendly",
        sourceLabel: getPlayerOfMatchSourceLabel("friendly"),
        resultLabel: "Sin resultado oficial",
        players: override.players,
        canEdit: true,
        loadedAt: override.updatedAt || match.loadedAt,
      } satisfies MatchRecord;
    })
    .sort((left, right) => left.date.localeCompare(right.date));
}

function cleanFriendlyRival(value: string) {
  return value.replace(/^\s*amistoso\s*[:\-]?\s*/i, "").trim() || "Rival amistoso";
}

function removeFriendlyAccents(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function areComparableRivals(left: string, right: string) {
  return (
    left === right ||
    (left.length >= 4 && right.includes(left)) ||
    (right.length >= 4 && left.includes(right))
  );
}

function getFixtureRival(match: LeagueFixtureMatch) {
  return match.localTeam === APP_TEAM_NAME ? match.visitorTeam : match.localTeam;
}

function getFixtureResultLabel(match: LeagueFixtureMatch) {
  if (
    match.status === "played" &&
    typeof match.localScore === "number" &&
    typeof match.visitorScore === "number"
  ) {
    return `${match.localTeam} ${match.localScore}-${match.visitorScore} ${match.visitorTeam}`;
  }

  if (match.status === "without-result") {
    return "Sin resultado publicado";
  }

  return "Pendiente";
}

function createFixturePlayerOfMatchId(match: LeagueFixtureMatch) {
  return `fixture-${match.id}`;
}

export function getFixtureOverrideArrayInput(
  input: UpdateFixtureMatchScheduleInput,
  key: "convokedPlayerNames" | "goalScorers",
  fallback: string[] = [],
) {
  return Object.hasOwn(input, key) ? (input[key] ?? []) : fallback;
}

export function getFixtureOverrideScoreInput(
  input: UpdateFixtureMatchScheduleInput,
  key: "localPenaltyScore" | "localScore" | "visitorPenaltyScore" | "visitorScore",
  fallback?: FixtureMatchScheduleOverride,
) {
  return Object.hasOwn(input, key) ? input[key] : fallback?.[key];
}

function buildManualGoalEvents(goalScorers: string[]): LeagueGoalEvent[] {
  return goalScorers.flatMap((playerName) => {
    const cleanPlayerName = stripGoalCountMarker(playerName);
    const count = parseGoalCountMarker(playerName);

    if (!cleanPlayerName) {
      return [];
    }

    return Array.from({ length: count }, () => ({
      playerName: cleanPlayerName,
      teamName: APP_TEAM_NAME,
    }));
  });
}

function formatManualGoalLabels(goalScorers: string[]) {
  return goalScorers.map((playerName) => `${APP_TEAM_NAME}: ${playerName}`);
}

export function applyFixtureMatchScheduleOverrides(
  matches: LeagueFixtureMatch[],
  overrides: FixtureMatchScheduleOverride[],
) {
  const overridesByMatchId = new Map(
    overrides.map((override) => [override.matchId, override]),
  );

  return matches.map((match) => {
    const override = overridesByMatchId.get(match.id);

    if (!override) {
      return match;
    }

    const { dateIso, time } = splitFixtureOverrideDateTime(override.dateTime);
    const nextDateIso = dateIso ?? match.dateIso;
    const hasOfficialScore =
      typeof match.localScore === "number" && typeof match.visitorScore === "number";
    const hasManualScore =
      typeof override.localScore === "number" &&
      typeof override.visitorScore === "number";
    const hasManualPenalties =
      typeof override.localPenaltyScore === "number" &&
      typeof override.visitorPenaltyScore === "number";
    const manualGoalEvents = buildManualGoalEvents(override.goalScorers);

    return {
      ...match,
      convokedPlayerNames: override.convokedPlayerNames,
      dateIso: nextDateIso,
      goalEvents: [...match.goalEvents, ...manualGoalEvents],
      goals: [...match.goals, ...formatManualGoalLabels(override.goalScorers)],
      localScore:
        !hasOfficialScore && hasManualScore ? override.localScore : match.localScore,
      localPenaltyScore: hasManualPenalties
        ? override.localPenaltyScore
        : match.localPenaltyScore,
      manualGoalScorers: override.goalScorers,
      resultOverrideUpdatedAt:
        hasManualScore || hasManualPenalties || override.goalScorers.length > 0
          ? override.updatedAt
          : undefined,
      roundDate: dateIso ? formatFixtureRoundDate(dateIso) : match.roundDate,
      scheduleOverrideUpdatedAt: override.updatedAt,
      status:
        !hasOfficialScore && hasManualScore
          ? "played"
          : getScheduleAdjustedStatus(match, nextDateIso),
      time: time ?? match.time,
      visitorScore:
        !hasOfficialScore && hasManualScore ? override.visitorScore : match.visitorScore,
      visitorPenaltyScore: hasManualPenalties
        ? override.visitorPenaltyScore
        : match.visitorPenaltyScore,
    };
  });
}

function normalizeFixtureOverrideDateTime(value: string) {
  if (!value) {
    return "";
  }

  const parsed = parseClubDateTime(value);

  return parsed ? parsed.slice(0, 16) : "";
}

function splitFixtureOverrideDateTime(value: string) {
  const normalized = normalizeFixtureOverrideDateTime(value);

  if (!normalized) {
    return {
      dateIso: undefined,
      time: undefined,
    };
  }

  const [dateIso, time] = normalized.split("T");

  return {
    dateIso,
    time,
  };
}

function getScheduleAdjustedStatus(
  match: LeagueFixtureMatch,
  dateIso?: string,
): LeagueMatchStatus {
  if (match.status === "played" || !dateIso) {
    return match.status;
  }

  return new Date(`${dateIso}T23:59:59-03:00`) < new Date()
    ? "without-result"
    : "pending";
}

function formatFixtureRoundDate(dateIso: string) {
  const date = new Date(`${dateIso}T12:00:00-03:00`);

  if (Number.isNaN(date.getTime())) {
    return dateIso;
  }

  return new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "long",
    timeZone: "America/Argentina/Buenos_Aires",
    weekday: "long",
  })
    .format(date)
    .replace(",", "");
}

function createMatchId(date: string, rival: string) {
  const rivalId = createClubPlayerId(rival) || "rival";

  return `match-${date}-${rivalId}`;
}

export function mapClubExpenseRowsToPlayerCredits(
  rows: unknown[][],
): PlayerExpenseCredit[] {
  return rowsToRecords(rows)
    .map((record) => {
      const playerName = pick(record, [
        "pagado_por",
        "jugador",
        "nombre",
        "player",
        "paid_by",
      ]);
      const amount = Math.abs(
        parseMoney(pick(record, ["monto", "importe", "amount", "valor"])),
      );
      const date = parseClubDateTime(pick(record, ["fecha", "date", "dia"]));

      if (!playerName || amount === 0 || !date) {
        return null;
      }

      return {
        playerName,
        amount,
        period: getPeriodFromDate(date) ?? getCurrentPeriod(),
      };
    })
    .filter(
      (
        credit,
      ): credit is PlayerExpenseCredit & {
        period: string;
      } => Boolean(credit),
    );
}

export function buildCoachRecordsData({
  period,
  costs,
  actuals,
  matches,
  status,
  message,
  cachedAt,
  revalidateSeconds,
}: {
  period: string;
  costs: FeeCalculatorCost[];
  actuals: FeeCalculatorActual[];
  matches: MatchRecord[];
  status: CoachRecordsData["source"]["status"];
  message: string;
  cachedAt: string;
  revalidateSeconds: number;
}): CoachRecordsData {
  const paymentPeriod = addMonthsToPeriod(period, 1);
  const coachMatches = matches
    .filter((match) => match.period === period && match.coachAttended)
    .sort((left, right) => left.date.localeCompare(right.date));
  const coachCost = findCoachCostForReportPeriod(costs, period);
  const effectiveActuals = coachCost
    ? mergeInferredFeeCalculatorActuals([coachCost], actuals, matches, period, false)
    : actuals;
  const inferredHours = coachMatches.length * 3;
  const actualHours = coachCost
    ? findActualUnitsForCost(coachCost, costs, effectiveActuals, period)
    : undefined;
  const totalHours =
    typeof actualHours === "number" && Number.isFinite(actualHours)
      ? actualHours
      : inferredHours;
  const hourlyRate = coachCost?.amount ?? 0;
  const actualAmount = coachCost
    ? findActualAmountForCost(coachCost, costs, effectiveActuals, period)
    : undefined;
  const totalCost =
    typeof actualAmount === "number" && Number.isFinite(actualAmount)
      ? actualAmount
      : hourlyRate * totalHours;
  const recordMatches = coachMatches.map((match): CoachRecordMatch => {
    const competitionLabel = formatCoachRecordCompetition(match.sourceType);

    return {
      competitionKind: match.sourceType,
      competitionLabel,
      date: match.date,
      hours: 3,
      id: match.id,
      rival: match.rival,
      venue: formatCoachRecordVenue(match.venue),
    };
  });
  const emailSubject = `DESGLOSE DT - ${formatPeriodLabel(period).toLocaleUpperCase("es-AR")}`;
  const emailBody = buildCoachRecordsEmailBody({
    hourlyRate,
    matches: recordMatches,
    paymentPeriod,
    period,
    totalCost,
    totalHours,
  });
  const sourceStatus =
    status === "ready" && recordMatches.length === 0 ? ("empty" as const) : status;

  return {
    costName: coachCost?.name ?? "",
    emailBody,
    emailCc: COACH_RECORDS_EMAIL_CC,
    emailSubject,
    emailTo: COACH_RECORDS_EMAIL_TO,
    emptyState: {
      title:
        sourceStatus === "empty"
          ? "Sin registros DT para este mes"
          : "No se pudo obtener el desglose DT",
      description:
        sourceStatus === "empty"
          ? "No hay partidos cargados con asistencia del DT en el mes seleccionado."
          : message,
    },
    hourlyRate,
    matches: recordMatches,
    paymentPeriod,
    period,
    source: {
      provider: "postgresql",
      status: sourceStatus,
      message,
      cachedAt,
      revalidateSeconds,
    },
    totalCost,
    totalHours,
  };
}

function findCoachCostForReportPeriod(costs: FeeCalculatorCost[], period: string) {
  const paymentPeriod = addMonthsToPeriod(period, 1);
  const coachCosts = costs.filter((cost) => getAutoActualCostKind(cost) === "coach");

  return (
    coachCosts.find((cost) => isCostActiveForPeriod(cost, period)) ??
    coachCosts.find((cost) => isCostActiveForPeriod(cost, paymentPeriod)) ??
    [...coachCosts]
      .filter((cost) => cost.startPeriod <= paymentPeriod)
      .sort((left, right) => right.startPeriod.localeCompare(left.startPeriod))[0] ??
    coachCosts[0]
  );
}

function buildCoachRecordsEmailBody({
  hourlyRate,
  matches,
  paymentPeriod,
  period,
  totalCost,
  totalHours,
}: {
  hourlyRate: number;
  matches: CoachRecordMatch[];
  paymentPeriod: string;
  period: string;
  totalCost: number;
  totalHours: number;
}) {
  const matchLines =
    matches.length > 0
      ? matches
          .map((match) => `${formatCoachRecordDate(match.date)} - ${match.rival}`)
          .join("\n")
      : "No hay partidos con asistencia del DT registrados para este mes.";

  return [
    "Buenas,",
    "",
    "Les envío el desglose del DT.",
    "",
    `Mes trabajado: ${formatPeriodLabel(period)}`,
    `Mes de pago: ${formatPeriodLabel(paymentPeriod)}`,
    "",
    matchLines,
    "",
    `Cantidad de horas reales: ${formatNumberForReport(totalHours)}`,
    `Valor hora DT: ${formatCurrency(hourlyRate)}`,
    `Costo total DT: ${formatCurrency(totalCost)}`,
  ].join("\n");
}

function formatCoachRecordDate(value: string) {
  const parsedDate = parseDate(value);

  if (!parsedDate) {
    return value;
  }

  const [year, month, day] = parsedDate.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
  }).format(date);
}

function formatCoachRecordCompetition(kind?: LeagueCompetitionKind) {
  const labels: Record<LeagueCompetitionKind, string> = {
    cup: "Copa",
    friendly: "Amistoso",
    league: "Liga",
  };

  return kind ? labels[kind] : "Partido";
}

function formatCoachRecordVenue(value: string) {
  const normalized = normalizeText(value);

  if (normalized === "local") {
    return "Local";
  }

  if (normalized === "visitante") {
    return "Visitante";
  }

  return value || "-";
}

function formatNumberForReport(value: number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
  }).format(value);
}

export function mapRowsToPaymentRecords(rows: unknown[][]): PaymentRecord[] {
  return rowsToRecords(rows)
    .map((record, index) => {
      const provider = normalizePaymentProvider(pick(record, ["provider", "proveedor"]));
      const now = new Date().toISOString();

      return {
        id: pick(record, ["id", "payment_id"]) || `payment-${index + 1}`,
        provider,
        externalId:
          pick(record, ["external_id", "externalid", "id_externo"]) ||
          `external-${index + 1}`,
        playerId: pick(record, ["player_id", "jugador_id", "id_jugador"]) || "-",
        playerName: pick(record, ["player_name", "jugador", "nombre"]) || "-",
        period:
          normalizePeriod(pick(record, ["period", "periodo", "mes"])) ??
          getCurrentPeriod(),
        amount: parseMoney(pick(record, ["amount", "monto", "importe"])),
        currency: pick(record, ["currency", "moneda"]) || "ARS",
        status: normalizePaymentStatus(pick(record, ["status", "estado"])),
        checkoutUrl: pick(record, ["checkout_url", "init_point", "url"]) || undefined,
        createdAt: parseDateTime(pick(record, ["created_at", "fecha"])) ?? now,
        updatedAt: parseDateTime(pick(record, ["updated_at", "actualizado_el"])) ?? now,
        rawEventType:
          pick(record, ["raw_event_type", "event_type", "evento"]) || undefined,
      };
    })
    .sort(compareByUpdatedAtDesc);
}

export function buildPaymentWritableRow(
  headers: string[],
  input: UpsertPaymentRecordInput,
  now: string,
) {
  const id = `PAY-${input.provider}-${input.externalId}`;
  const fallbackValues: Record<string, string | number> = {
    id,
    payment_id: id,
    provider: input.provider,
    proveedor: input.provider,
    external_id: input.externalId,
    externalid: input.externalId,
    id_externo: input.externalId,
    player_id: input.playerId ?? "",
    jugador_id: input.playerId ?? "",
    id_jugador: input.playerId ?? "",
    player_name: input.playerName ?? "",
    jugador: input.playerName ?? "",
    nombre: input.playerName ?? "",
    period: input.period ?? getCurrentPeriod(),
    periodo: input.period ?? getCurrentPeriod(),
    mes: input.period ?? getCurrentPeriod(),
    amount: input.amount ?? 0,
    monto: input.amount ?? 0,
    importe: input.amount ?? 0,
    currency: input.currency ?? "ARS",
    moneda: input.currency ?? "ARS",
    status: input.status,
    estado: input.status,
    checkout_url: input.checkoutUrl ?? "",
    init_point: input.checkoutUrl ?? "",
    url: input.checkoutUrl ?? "",
    created_at: now,
    fecha: now,
    updated_at: now,
    actualizado_el: now,
    raw_event_type: input.rawEventType ?? "",
    event_type: input.rawEventType ?? "",
    evento: input.rawEventType ?? "",
  };

  return headers.map((header) => fallbackValues[header] ?? "");
}

export function buildPlayersExport(players: PlayerRecord[]): ExportData {
  const columns: ExportColumn[] = [
    { key: "id", header: "ID" },
    { key: "name", header: "Nombre" },
    { key: "category", header: "Categoria" },
    { key: "phone", header: "Telefono" },
    { key: "monthlyFee", header: "Valor de cuota", type: "currency" },
    { key: "status", header: "Estado" },
    { key: "joinedAt", header: "Fecha alta", type: "date" },
    { key: "leftAt", header: "Fecha baja", type: "date" },
    { key: "observations", header: "Observaciones" },
  ];
  const rows = players.map<ExportRow>((player) => ({
    id: player.id,
    name: player.name,
    category: player.category,
    phone: player.phone,
    monthlyFee: player.monthlyFee,
    status: formatPlayerStatus(player),
    joinedAt: player.joinedAt ?? "",
    leftAt: player.leftAt ?? "",
    observations: player.observations,
  }));

  return buildExportData("players", "Jugadores", "jugadores", columns, rows);
}

export function buildFeesExport(players: PlayerRecord[], fees: FeeRecord[]): ExportData {
  const playersById = new Map(players.map((player) => [player.id, player]));
  const columns: ExportColumn[] = [
    { key: "id", header: "ID" },
    { key: "playerId", header: "ID jugador" },
    { key: "playerName", header: "Jugador" },
    { key: "category", header: "Categoria" },
    { key: "period", header: "Periodo" },
    { key: "amount", header: "Monto", type: "currency" },
    { key: "status", header: "Estado" },
    { key: "dueDate", header: "Vencimiento", type: "date" },
    { key: "paidAt", header: "Fecha de pago", type: "date" },
  ];
  const rows = fees.map<ExportRow>((fee) => {
    const player = playersById.get(fee.playerId);

    return {
      id: fee.id,
      playerId: fee.playerId,
      playerName: player?.name ?? fee.playerId,
      category: player?.category ?? "",
      period: fee.period,
      amount: fee.amount,
      status: formatFeeStatus(fee.status),
      dueDate: fee.dueDate ?? "",
      paidAt: fee.paidAt ?? "",
    };
  });

  return buildExportData("fees", "Cuotas", "cuotas", columns, rows);
}

export function buildIncomeExport(
  players: PlayerRecord[],
  fees: FeeRecord[],
): ExportData {
  const playersById = new Map(players.map((player) => [player.id, player]));
  const columns: ExportColumn[] = [
    { key: "period", header: "Periodo" },
    { key: "paidAt", header: "Fecha de pago", type: "date" },
    { key: "playerId", header: "ID jugador" },
    { key: "playerName", header: "Jugador" },
    { key: "category", header: "Categoria" },
    { key: "amount", header: "Ingreso", type: "currency" },
    { key: "source", header: "Origen" },
  ];
  const rows = fees
    .filter((fee) => fee.status === "paid")
    .sort(compareFeesDesc)
    .map<ExportRow>((fee) => {
      const player = playersById.get(fee.playerId);

      return {
        period: fee.period,
        paidAt: fee.paidAt ?? "",
        playerId: fee.playerId,
        playerName: player?.name ?? fee.playerId,
        category: player?.category ?? "",
        amount: fee.amount,
        source: "Cuota",
      };
    });

  return buildExportData("income", "Ingresos", "ingresos", columns, rows);
}

export function buildCashFlowExport(
  transactions: CashFlowTransactionRecord[],
): ExportData {
  const columns: ExportColumn[] = [
    { key: "id", header: "ID" },
    { key: "date", header: "Fecha", type: "date" },
    { key: "period", header: "Periodo" },
    { key: "type", header: "Tipo" },
    { key: "concept", header: "Concepto" },
    { key: "amount", header: "Monto", type: "currency" },
    { key: "scenario", header: "Escenario" },
    { key: "repeatsMonthly", header: "Recurrente" },
    { key: "startPeriod", header: "Desde" },
    { key: "endPeriod", header: "Hasta" },
    { key: "notes", header: "Notas" },
  ];
  const rows = transactions.map<ExportRow>((transaction) => ({
    id: transaction.id,
    date: transaction.date ?? "",
    period: transaction.period,
    type: transaction.type === "income" ? "Ingreso" : "Gasto",
    concept: transaction.concept,
    amount: transaction.type === "income" ? transaction.amount : -transaction.amount,
    scenario: transaction.scenario === "draft" ? "Borrador" : "Real",
    repeatsMonthly: transaction.repeatsMonthly ? "Si" : "No",
    startPeriod: transaction.startPeriod,
    endPeriod: transaction.endPeriod,
    notes: transaction.notes,
  }));

  return buildExportData("cash-flow", "Cash Flow", "cash-flow", columns, rows);
}

function buildExportData(
  dataset: ExportDataset,
  title: string,
  fileName: string,
  columns: ExportColumn[],
  rows: ExportRow[],
): ExportData {
  return {
    dataset,
    title,
    fileName,
    generatedAt: new Date().toISOString(),
    columns,
    rows,
  };
}

function formatFeeStatus(status: FeeStatus) {
  if (status === "paid") {
    return "Pagada";
  }

  if (status === "overdue") {
    return "Vencida";
  }

  return "Pendiente";
}

function formatPlayerStatus(player: PlayerRecord) {
  if (isDroppedPlayer(player)) {
    return "Inactivo";
  }

  return player.status || "Activo";
}

export function buildDashboardData({
  period,
  players,
  fees,
  feeCalculations,
  status,
  message,
  cachedAt,
  revalidateSeconds,
}: {
  period: string;
  players: PlayerRecord[];
  fees: FeeRecord[];
  feeCalculations: FeePlayerCalculation[];
  status: DashboardData["source"]["status"];
  message: string;
  cachedAt: string;
  revalidateSeconds: number;
}): DashboardData {
  const currentPeriod = period;
  const currentYear = Number(period.slice(0, 4));
  const paidFees = fees.filter((fee) => fee.status === "paid");
  const pendingFees = fees.filter((fee) => fee.status !== "paid");
  const overdueFees = fees.filter((fee) => fee.status === "overdue");
  const monthlyRevenue = paidFees
    .filter(
      (fee) =>
        fee.period === currentPeriod || getPeriodFromDate(fee.paidAt) === currentPeriod,
    )
    .reduce((total, fee) => total + fee.amount, 0);
  const annualRevenue = paidFees
    .filter((fee) => fee.period.startsWith(`${currentYear}-`))
    .reduce((total, fee) => total + fee.amount, 0);
  const overduePlayerIds = new Set(overdueFees.map((fee) => fee.playerId));
  const pendingPlayerIds = new Set(pendingFees.map((fee) => fee.playerId));
  const totalPlayers = players.length || new Set(fees.map((fee) => fee.playerId)).size;
  const activePlayers =
    players.length > 0
      ? players.filter((player) => !isDroppedPlayer(player)).length
      : totalPlayers;
  const debtors = overduePlayerIds.size;
  const delinquencyRate = activePlayers > 0 ? debtors / activePlayers : 0;
  const newPlayers = players.filter(
    (player) => getPeriodFromDate(player.joinedAt) === currentPeriod,
  ).length;
  const droppedPlayers = players.filter((player) => {
    const leftPeriod = getPeriodFromDate(player.leftAt);

    return leftPeriod === currentPeriod || (isDroppedPlayer(player) && !leftPeriod);
  }).length;
  const upToDatePlayers =
    players.length > 0
      ? players.filter(
          (player) => !isDroppedPlayer(player) && !pendingPlayerIds.has(player.id),
        ).length
      : Math.max(totalPlayers - pendingPlayerIds.size, 0);
  const pendingNotOverduePlayers = Array.from(pendingPlayerIds).filter(
    (playerId) => !overduePlayerIds.has(playerId),
  ).length;

  return {
    period,
    metrics: [
      {
        id: "total-players",
        title: "Cantidad de jugadores",
        value: formatInteger(activePlayers),
        detail: `${formatInteger(totalPlayers)} registrados`,
        tone: "neutral",
      },
      {
        id: "delinquency-rate",
        title: "Morosidad",
        value: formatPercent(delinquencyRate),
        detail: `${formatInteger(debtors)} jugadores morosos`,
        tone: debtors > 0 ? "danger" : "success",
      },
      {
        id: "monthly-income",
        title: "Ingresos del mes",
        value: formatCurrency(monthlyRevenue),
        detail: currentPeriod,
        tone: "success",
      },
      {
        id: "annual-income",
        title: "Ingresos del año",
        value: formatCurrency(annualRevenue),
        detail: `Comparativa ${currentYear}`,
        tone: "success",
      },
      {
        id: "new-players",
        title: "Jugadores nuevos",
        value: formatInteger(newPlayers),
        detail: currentPeriod,
        tone: newPlayers > 0 ? "success" : "neutral",
      },
      {
        id: "dropped-players",
        title: "Jugadores dados de baja",
        value: formatInteger(droppedPlayers),
        detail: "Mes actual o estado baja",
        tone: droppedPlayers > 0 ? "warning" : "neutral",
      },
    ],
    charts: {
      feeStatus: buildFeeStatusChart(
        paidFees.length,
        pendingFees.length,
        overdueFees.length,
      ),
      playerStatus: buildPlayerStatusChart(
        upToDatePlayers,
        debtors,
        pendingNotOverduePlayers,
      ),
      monthlyCollections: buildMonthlyCollections(fees),
      annualComparison: buildAnnualComparison(fees),
      playerLifecycle: buildPlayerLifecycle(players),
      delinquencyTrend: buildDelinquencyTrend(players, fees),
    },
    players: buildPlayerTableRows(players, fees, feeCalculations, period),
    emptyState: {
      title: status === "ready" ? "Dashboard principal" : "Dashboard sin datos",
      description:
        status === "ready"
          ? "Resumen operativo de jugadores, cuotas e ingresos."
          : "Cargá jugadores y cuotas para ver el dashboard completo.",
    },
    source: {
      provider: "postgresql",
      status,
      message,
      cachedAt,
      revalidateSeconds,
    },
  };
}

export function buildFallbackDashboardData({
  period,
  status,
  message,
  cachedAt,
  revalidateSeconds,
}: {
  period: string;
  status: DashboardData["source"]["status"];
  message: string;
  cachedAt: string;
  revalidateSeconds: number;
}): DashboardData {
  return {
    period,
    metrics: buildEmptyMetrics(),
    charts: {
      feeStatus: buildFeeStatusChart(0, 0, 0),
      playerStatus: buildPlayerStatusChart(0, 0, 0),
      monthlyCollections: buildMonthlyCollections([]),
      annualComparison: buildAnnualComparison([]),
      playerLifecycle: buildPlayerLifecycle([]),
      delinquencyTrend: buildDelinquencyTrend([], []),
    },
    players: [],
    emptyState: {
      title: "Dashboard sin datos",
      description: "Cargá jugadores para empezar a ver información del plantel.",
    },
    source: {
      provider: "postgresql",
      status,
      message,
      cachedAt,
      revalidateSeconds,
    },
  };
}

function buildFeeStatusChart(
  paid: number,
  pending: number,
  overdue: number,
): ChartDatum[] {
  return [
    { label: "Cobradas", value: paid },
    { label: "Pendientes", value: Math.max(pending - overdue, 0) },
    { label: "Vencidas", value: overdue },
  ];
}

function buildPlayerStatusChart(
  upToDate: number,
  overdue: number,
  pending: number,
): ChartDatum[] {
  return [
    { label: "Al dia", value: upToDate },
    { label: "Con pendientes", value: pending },
    { label: "Morosos", value: overdue },
  ];
}

function buildMonthlyCollections(fees: FeeRecord[]): MonthlyCollectionPoint[] {
  const periods = getLastPeriods(12);

  return periods.map((period) => {
    const periodFees = fees.filter((fee) => fee.period === period);
    const paid = periodFees.filter((fee) => fee.status === "paid");
    const pending = periodFees.filter((fee) => fee.status !== "paid");
    const overdue = periodFees.filter((fee) => fee.status === "overdue");

    return {
      period,
      label: formatPeriodLabel(period),
      ingresos: paid.reduce((total, fee) => total + fee.amount, 0),
      cobradas: paid.length,
      pendientes: pending.length,
      morosas: overdue.length,
    };
  });
}

function buildAnnualComparison(fees: FeeRecord[]): AnnualComparisonPoint[] {
  return getLastYears(5).map((year) => {
    const yearFees = fees.filter((fee) => fee.period.startsWith(`${year}-`));
    const paid = yearFees.filter((fee) => fee.status === "paid");
    const pending = yearFees.filter((fee) => fee.status !== "paid");
    const overdue = yearFees.filter((fee) => fee.status === "overdue");

    return {
      year: String(year),
      ingresos: paid.reduce((total, fee) => total + fee.amount, 0),
      cobradas: paid.length,
      pendientes: pending.length,
      morosas: overdue.length,
    };
  });
}

function buildPlayerLifecycle(players: PlayerRecord[]): PlayerLifecyclePoint[] {
  return getLastPeriods(12).map((period) => {
    const newPlayers = players.filter(
      (player) => getPeriodFromDate(player.joinedAt) === period,
    );
    const droppedPlayers = players.filter(
      (player) => getPeriodFromDate(player.leftAt) === period,
    );

    return {
      period,
      label: formatPeriodLabel(period),
      activos: players.filter((player) => isPlayerActiveInPeriod(player, period)).length,
      nuevos: newPlayers.length,
      bajas: droppedPlayers.length,
    };
  });
}

function buildDelinquencyTrend(
  players: PlayerRecord[],
  fees: FeeRecord[],
): DelinquencyTrendPoint[] {
  const playerIdsFromFees = Array.from(new Set(fees.map((fee) => fee.playerId)));

  return getLastPeriods(12).map((period) => {
    const periodFees = fees.filter((fee) => fee.period === period);
    const overduePlayerIds = new Set(
      periodFees.filter((fee) => fee.status === "overdue").map((fee) => fee.playerId),
    );
    const total =
      players.length > 0
        ? players.filter((player) => isPlayerActiveInPeriod(player, period)).length
        : playerIdsFromFees.length;
    const morosos = overduePlayerIds.size;

    return {
      period,
      label: formatPeriodLabel(period),
      morosos,
      total,
      porcentaje: total > 0 ? Math.round((morosos / total) * 100) : 0,
    };
  });
}

function buildPlayerTableRows(
  players: PlayerRecord[],
  fees: FeeRecord[],
  feeCalculations: FeePlayerCalculation[],
  period: string,
): PlayerTableRow[] {
  const feesByPlayer = groupFeesByPlayer(fees);
  const playerIdsFromFees = Array.from(new Set(fees.map((fee) => fee.playerId)));
  const feeCalculationsByPlayerId = new Map(
    feeCalculations.map((calculation) => [calculation.playerId, calculation]),
  );
  const feeCalculationsByPlayerName = new Map(
    feeCalculations.map((calculation) => [
      normalizeClubPlayerName(calculation.playerName),
      calculation,
    ]),
  );
  const sourcePlayers =
    players.length > 0
      ? players.filter((player) => !isDroppedPlayer(player))
      : playerIdsFromFees.map((playerId) => ({
          id: playerId,
          name: playerId,
          category: "Sin categoria",
          dni: "",
          birthDate: "",
          jerseyNumber: "",
          profilePhotoDataUrl: "",
          position: "",
          secondPosition: "",
          phone: "-",
          email: "",
          monthlyFee: 0,
          observations: "-",
          status: "",
        }));

  return sourcePlayers.map((player) => {
    const playerFees = feesByPlayer.get(player.id) ?? [];
    const currentFee = findCurrentFee(playerFees, period);
    const latestFee = findLatestFee(playerFees);
    const latestPaidFee = findLatestPaidFee(playerFees);
    const calculatedFee =
      feeCalculationsByPlayerId.get(player.id) ??
      feeCalculationsByPlayerName.get(normalizeClubPlayerName(player.name));
    const feeAmount =
      calculatedFee?.finalQuota ?? currentFee?.amount ?? player.monthlyFee ?? 0;
    const feeSource = calculatedFee
      ? "calculator"
      : currentFee
        ? "payments"
        : player.monthlyFee
          ? "player"
          : "none";
    const hasDefinedFee = feeSource !== "none" && feeAmount > 0;
    const status = getPlayerPaymentStatus(
      playerFees,
      currentFee,
      latestFee,
      hasDefinedFee,
    );

    return {
      id: player.id,
      name: player.name,
      category: player.category,
      phone: player.phone,
      fee: hasDefinedFee ? formatCurrency(feeAmount) : "-",
      feeAmount,
      feePeriod: period,
      feeSource: hasDefinedFee ? feeSource : "none",
      status,
      lastPayment: latestPaidFee?.paidAt ? formatDate(latestPaidFee.paidAt) : "-",
      lastPaymentDate: latestPaidFee?.paidAt,
      observations: buildPlayerObservation(player, status, hasDefinedFee),
    };
  });
}

export function buildPlayerFromFees(
  playerId: string,
  fees: FeeRecord[],
  lookupKeys = buildPlayerLookupKeys(playerId),
): PlayerRecord | null {
  const fee = fees.find((candidate) =>
    lookupSetsIntersect(buildPlayerLookupKeys(candidate.playerId), lookupKeys),
  );

  if (!fee) {
    return null;
  }

  return {
    id: fee.playerId,
    name: fee.playerId,
    category: "Sin categoria",
    dni: "",
    birthDate: "",
    jerseyNumber: "",
    profilePhotoDataUrl: "",
    position: "",
    secondPosition: "",
    phone: "-",
    email: "",
    monthlyFee: 0,
    observations: "-",
    status: "",
  };
}

export function buildPlayerProfile(
  player: PlayerRecord,
  fees: FeeRecord[],
  year: number,
  feeCalculations: FeePlayerCalculation[] = [],
  matchSummaries = new Map<string, PlayerMonthMatchSummary>(),
  quotaDefinitions = new Map<
    string,
    { status: "defined" | "undefined"; reason: string }
  >(),
): PlayerProfile {
  const playerFees = fees.filter((fee) => fee.playerId === player.id);

  return {
    id: player.id,
    name: player.name,
    category: player.category,
    phone: player.phone,
    observations: player.observations,
    year,
    history: buildPlayerHistory(playerFees),
    months: buildYearMonths(
      playerFees,
      year,
      feeCalculations,
      matchSummaries,
      quotaDefinitions,
    ),
  };
}

function buildPlayerHistory(fees: FeeRecord[]): PlayerFeeHistoryItem[] {
  return [...fees].sort(compareFeesDesc).map((fee) => ({
    id: fee.id,
    period: fee.period,
    amount: fee.amount > 0 ? formatCurrency(fee.amount) : "-",
    status: toPlayerPaymentStatus(fee.status),
    dueDate: fee.dueDate ? formatDate(fee.dueDate) : "-",
    paidAt: fee.paidAt ? formatDate(fee.paidAt) : "-",
  }));
}

function buildYearMonths(
  fees: FeeRecord[],
  year: number,
  feeCalculations: FeePlayerCalculation[] = [],
  matchSummaries = new Map<string, PlayerMonthMatchSummary>(),
  quotaDefinitions = new Map<
    string,
    { status: "defined" | "undefined"; reason: string }
  >(),
): PlayerYearMonth[] {
  return Array.from({ length: 12 }, (_, index) => {
    const period = `${year}-${String(index + 1).padStart(2, "0")}`;
    const fee = fees.find((candidate) => candidate.period === period);
    const calculation = feeCalculations.find(
      (candidate) => candidate.currentPeriod === period,
    );
    const amountValue =
      calculation?.finalQuota ?? (fee?.amount && fee.amount > 0 ? fee.amount : 0);
    const amountSource = calculation
      ? "calculator"
      : fee?.amount && fee.amount > 0
        ? "payments"
        : "none";
    const quotaDefinition = quotaDefinitions.get(period);
    const quotaStatus =
      quotaDefinition?.status ??
      (amountSource === "calculator" || amountSource === "payments"
        ? "defined"
        : "undefined");
    const quotaStatusReason =
      quotaDefinition?.reason ||
      (quotaStatus === "undefined" ? "Falta definir la cuota de este mes." : "");

    return {
      period,
      label: formatFullMonthLabel(period),
      status: fee?.status === "paid" ? "paid" : "unpaid",
      quotaStatus,
      quotaStatusReason,
      amount: amountValue > 0 ? formatCurrency(amountValue) : "-",
      amountValue,
      amountSource,
      dueDate: fee?.dueDate ? formatDate(fee.dueDate) : formatDate(`${period}-10`),
      paidAt: fee?.paidAt ? formatDate(fee.paidAt) : "-",
      matchSummary: matchSummaries.get(period),
    };
  });
}

export function buildPlayerMonthMatchSummary(
  evaluatedPeriod: string,
  calculation: FeePlayerCalculation,
  summary?: FeePlayerMatchSummary,
): PlayerMonthMatchSummary {
  return {
    evaluatedPeriod,
    totalMatches: summary?.totalMatches ?? calculation.totalMatches,
    playedMatches: summary?.playedMatches ?? calculation.playedMatches,
    attendanceRate: summary?.attendanceRate ?? calculation.attendanceRate,
    presentMatches: (summary?.matches ?? calculation.matches).map((match) => ({
      ...match,
      attended: true,
    })),
    absentMatches: (summary?.absentMatches ?? []).map((match) => ({
      ...match,
      attended: false,
    })),
  };
}

export function feePlayerCalculationMatchesLookup(
  calculation: FeePlayerCalculation,
  lookupKeys: Set<string>,
) {
  return lookupSetsIntersect(
    buildPlayerLookupKeys(calculation.playerId, calculation.playerName),
    lookupKeys,
  );
}

export function feePlayerMatchSummaryMatchesLookup(
  summary: FeePlayerMatchSummary,
  lookupKeys: Set<string>,
) {
  return lookupSetsIntersect(
    buildPlayerLookupKeys(summary.playerId, summary.playerName),
    lookupKeys,
  );
}

function toPlayerPaymentStatus(status: FeeStatus): PlayerPaymentStatus {
  if (status === "paid") {
    return "paid";
  }

  if (status === "overdue") {
    return "debt";
  }

  return "pending";
}

function groupFeesByPlayer(fees: FeeRecord[]) {
  const grouped = new Map<string, FeeRecord[]>();

  for (const fee of fees) {
    const current = grouped.get(fee.playerId) ?? [];
    current.push(fee);
    grouped.set(fee.playerId, current);
  }

  return grouped;
}

function findCurrentFee(fees: FeeRecord[], period: string) {
  return fees.find((fee) => fee.period === period);
}

function findLatestFee(fees: FeeRecord[]) {
  return [...fees].sort(compareFeesDesc)[0];
}

function findLatestPaidFee(fees: FeeRecord[]) {
  return fees.filter((fee) => fee.status === "paid").sort(compareFeesDesc)[0];
}

function compareFeesDesc(a: FeeRecord, b: FeeRecord) {
  const aDate = a.paidAt ?? a.dueDate ?? `${a.period}-01`;
  const bDate = b.paidAt ?? b.dueDate ?? `${b.period}-01`;

  return bDate.localeCompare(aDate);
}

function getPlayerPaymentStatus(
  fees: FeeRecord[],
  currentFee?: FeeRecord,
  latestFee?: FeeRecord,
  hasCurrentCharge = false,
): PlayerPaymentStatus {
  if (currentFee?.status === "paid") {
    return "paid";
  }

  if (hasCurrentCharge && !currentFee) {
    return "pending";
  }

  if (fees.some((fee) => fee.status === "overdue")) {
    return "debt";
  }

  if (!currentFee && latestFee?.status === "paid") {
    return "paid";
  }

  return "pending";
}

function buildPlayerObservation(
  player: PlayerRecord,
  status: PlayerPaymentStatus,
  hasDefinedFee = true,
) {
  if (player.observations && player.observations !== "-") {
    return player.observations;
  }

  if (!hasDefinedFee) {
    return "Sin cuota definida";
  }

  if (status === "paid") {
    return "Al dia";
  }

  if (status === "debt") {
    return "Requiere seguimiento";
  }

  return "Pendiente de pago";
}

export function isDroppedPlayer(player: PlayerRecord) {
  if (player.leftAt) {
    return true;
  }

  return [
    "baja",
    "dado de baja",
    "dado_de_baja",
    "inactivo",
    "inactive",
    "egresado",
    "deleted",
  ].includes(player.status);
}

function isPlayerActiveInPeriod(player: PlayerRecord, period: string) {
  const joinedPeriod = getPeriodFromDate(player.joinedAt);
  const leftPeriod = getPeriodFromDate(player.leftAt);

  if (joinedPeriod && joinedPeriod > period) {
    return false;
  }

  if (leftPeriod) {
    return leftPeriod > period;
  }

  return !isDroppedPlayer(player);
}

function normalizeFeeCalculatorCostType(value: string): FeeCalculatorCostType {
  const type = normalizeText(value);

  if (["cancha", "canchas", "court", "jornada", "jornadas"].includes(type)) {
    return "court";
  }

  if (
    [
      "director tecnico",
      "dt",
      "profesor",
      "coach",
      "entrenador",
      "hora_dt",
      "horas_dt",
    ].includes(type)
  ) {
    return "coach";
  }

  if (["fijo", "fixed", "mensual"].includes(type)) {
    return "fixed";
  }

  return "custom";
}

export function normalizeFeeCalculatorCostInput(
  input: UpsertFeeCalculatorCostInput,
): Omit<FeeCalculatorCost, "active" | "createdAt" | "updatedAt"> {
  const startPeriod = normalizePeriod(input.startPeriod);
  const endPeriod = normalizePeriod(input.endPeriod);
  const period = startPeriod ?? endPeriod;

  if (!period) {
    throw new DataServiceError(
      "El mes del costo debe tener formato AAAA-MM.",
      "CONFIGURATION_ERROR",
    );
  }

  return {
    id: input.id?.trim() ?? "",
    name: input.name.trim(),
    type: input.type,
    startPeriod: period,
    endPeriod: period,
    amount: Math.max(Number(input.amount), 0),
    repeatsMonthly: false,
    splitBetween: Math.max(Math.round(Number(input.splitBetween)), 1),
    assignedPlayerIds: normalizeAssignedPlayerIds(input.assignedPlayerIds),
    forecastUnits: Math.max(Number(input.forecastUnits), 0),
    notes: input.notes?.trim() ?? "",
  };
}

export function normalizeCashFlowTransactionInput(
  input: UpsertCashFlowTransactionInput,
): Omit<CashFlowTransactionRecord, "active" | "source" | "createdAt" | "updatedAt"> {
  const date = parseDate(input.date);
  const period = normalizePeriod(input.period);
  const startPeriod = normalizePeriod(input.startPeriod);
  const endPeriod = normalizePeriod(input.endPeriod);

  if (!date) {
    throw new CashFlowInputError("La fecha del movimiento debe ser valida.");
  }

  if (!period || !startPeriod || !endPeriod) {
    throw new CashFlowInputError("El periodo del movimiento debe tener formato AAAA-MM.");
  }

  const repeatsMonthly = Boolean(input.repeatsMonthly);
  const normalizedStartPeriod = repeatsMonthly ? startPeriod : period;
  const normalizedEndPeriod = repeatsMonthly
    ? endPeriod < startPeriod
      ? startPeriod
      : endPeriod
    : period;

  return {
    id: input.id?.trim() ?? "",
    date,
    period,
    type: input.type,
    concept: input.concept.trim(),
    amount: Math.max(Number(input.amount), 0),
    repeatsMonthly,
    startPeriod: normalizedStartPeriod,
    endPeriod: normalizedEndPeriod,
    notes: input.notes?.trim() ?? "",
    scenario: input.scenario ?? "real",
    incomeKind: input.incomeKind ?? "general",
    participantPlayerIds:
      input.incomeKind === "fundraising"
        ? normalizeAssignedPlayerIds(input.participantPlayerIds)
        : [],
    fundraisingAllocations: [],
  };
}

export function normalizeFeeCalculatorActualInput(
  input: UpdateFeeCalculatorActualInput,
): Omit<FeeCalculatorActual, "id" | "updatedAt"> {
  return {
    costId: input.costId.trim(),
    period: input.period,
    actualUnits: Math.max(Number(input.actualUnits), 0),
    actualAmount:
      typeof input.actualAmount === "number" && Number.isFinite(input.actualAmount)
        ? Math.max(input.actualAmount, 0)
        : undefined,
    notes: input.notes?.trim() ?? "",
  };
}

export function normalizeFeeRefundPolicyInput(
  input: UpdateFeeRefundPolicyInput,
): FeeRefundPolicyRule[] {
  const rules = input.rules
    .map((rule) => ({
      fromPercent: Math.max(Number(rule.fromPercent), 0),
      toPercent: Math.min(Math.max(Number(rule.toPercent), 0), 100),
      refundPercent: Math.min(Math.max(Number(rule.refundPercent), 0), 100),
    }))
    .filter(
      (rule) =>
        Number.isFinite(rule.fromPercent) &&
        Number.isFinite(rule.toPercent) &&
        Number.isFinite(rule.refundPercent) &&
        rule.toPercent >= rule.fromPercent,
    )
    .sort((left, right) => left.fromPercent - right.fromPercent);

  if (rules.length === 0) {
    throw new DataServiceError(
      "La politica de devoluciones debe tener al menos una regla valida.",
      "CONFIGURATION_ERROR",
    );
  }

  return rules;
}

function buildCashFlowWritableRow(
  headers: string[],
  transaction: CashFlowTransactionRecord,
) {
  const now = new Date().toISOString();
  const values: Record<string, string | number> = {
    tipo_ingreso: transaction.incomeKind ?? "general",
    participantes: JSON.stringify(transaction.participantPlayerIds ?? []),
    reparto_recaudacion: JSON.stringify(transaction.fundraisingAllocations ?? []),
    id: transaction.id,
    movimiento_id: transaction.id,
    transaction_id: transaction.id,
    cash_flow_id: transaction.id,
    fecha: transaction.date ?? "",
    date: transaction.date ?? "",
    dia: transaction.date ?? "",
    periodo: transaction.period,
    period: transaction.period,
    mes: transaction.period,
    tipo: transaction.type === "income" ? "ingreso" : "gasto",
    type: transaction.type,
    movimiento: transaction.type,
    clase: transaction.type,
    concepto: transaction.concept,
    descripcion: transaction.concept,
    description: transaction.concept,
    detalle: transaction.concept,
    monto: transaction.amount,
    importe: transaction.amount,
    amount: transaction.amount,
    valor: transaction.amount,
    total: transaction.amount,
    repite_mensual: transaction.repeatsMonthly ? "true" : "false",
    repite: transaction.repeatsMonthly ? "true" : "false",
    mensual: transaction.repeatsMonthly ? "true" : "false",
    recurrente: transaction.repeatsMonthly ? "true" : "false",
    vigencia_desde: transaction.startPeriod,
    desde: transaction.startPeriod,
    start_period: transaction.startPeriod,
    periodo_desde: transaction.startPeriod,
    vigencia_hasta: transaction.endPeriod,
    hasta: transaction.endPeriod,
    end_period: transaction.endPeriod,
    periodo_hasta: transaction.endPeriod,
    notas: transaction.notes,
    notes: transaction.notes,
    observaciones: transaction.notes,
    escenario: transaction.scenario,
    scenario: transaction.scenario,
    tipo_escenario: transaction.scenario,
    activo: transaction.active ? "true" : "false",
    active: transaction.active ? "true" : "false",
    creado_en: transaction.createdAt ?? now,
    created_at: transaction.createdAt ?? now,
    actualizado_en: transaction.updatedAt ?? now,
    updated_at: transaction.updatedAt ?? now,
  };

  return headers.map((header) => values[header] ?? "");
}

export function buildFeeCalculatorCostWritableRow(
  headers: string[],
  cost: FeeCalculatorCost,
) {
  const values: Record<string, string | number> = {
    id: cost.id,
    costo_id: cost.id,
    nombre: cost.name,
    name: cost.name,
    costo: cost.name,
    tipo: cost.type,
    type: cost.type,
    vigencia_desde: cost.startPeriod,
    desde: cost.startPeriod,
    start_period: cost.startPeriod,
    vigencia_hasta: cost.endPeriod,
    hasta: cost.endPeriod,
    end_period: cost.endPeriod,
    monto: cost.amount,
    importe: cost.amount,
    amount: cost.amount,
    valor: cost.amount,
    repite_mensual: cost.repeatsMonthly ? "true" : "false",
    repite: cost.repeatsMonthly ? "true" : "false",
    repeats_monthly: cost.repeatsMonthly ? "true" : "false",
    dividir_entre: cost.splitBetween,
    personas: cost.splitBetween,
    split_between: cost.splitBetween,
    jugadores_asignados:
      cost.assignedPlayerIds.length > 0
        ? cost.assignedPlayerIds.join(", ")
        : "todos_activos",
    assigned_player_ids: cost.assignedPlayerIds.join(", "),
    cantidad_estimada: cost.forecastUnits,
    canchas_estimadas: cost.forecastUnits,
    forecast_units: cost.forecastUnits,
    notas: cost.notes,
    notes: cost.notes,
    observaciones: cost.notes,
    activo: cost.active ? "true" : "false",
    active: cost.active ? "true" : "false",
    creado_en: cost.createdAt,
    created_at: cost.createdAt,
    actualizado_en: cost.updatedAt,
    updated_at: cost.updatedAt,
  };

  return headers.map((header) => values[header] ?? "");
}

export function buildFeeCalculatorActualWritableRow(
  headers: string[],
  actual: FeeCalculatorActual,
) {
  const values: Record<string, string | number> = {
    id: actual.id,
    real_id: actual.id,
    actual_id: actual.id,
    costo_id: actual.costId,
    cost_id: actual.costId,
    id_costo: actual.costId,
    periodo: actual.period,
    period: actual.period,
    mes: actual.period,
    cantidad_real: actual.actualUnits,
    canchas_reales: actual.actualUnits,
    actual_units: actual.actualUnits,
    cantidad: actual.actualUnits,
    monto_real: actual.actualAmount ?? "",
    importe_real: actual.actualAmount ?? "",
    actual_amount: actual.actualAmount ?? "",
    total_real: actual.actualAmount ?? "",
    monto_pagado: actual.actualAmount ?? "",
    notas: actual.notes,
    notes: actual.notes,
    observaciones: actual.notes,
    actualizado_en: actual.updatedAt,
    updated_at: actual.updatedAt,
  };

  return headers.map((header) => values[header] ?? "");
}

export function normalizeFeeCalculatorPlayerStatusInput(
  input: UpdateFeeCalculatorPlayerStatusInput,
): Omit<FeeCalculatorPlayerStatusRecord, "id" | "updatedAt"> {
  const period = normalizePeriod(input.period);

  if (!period) {
    throw new DataServiceError(
      "El periodo del jugador debe tener formato AAAA-MM.",
      "CONFIGURATION_ERROR",
    );
  }

  return {
    playerId: input.playerId.trim(),
    playerName: input.playerName.trim(),
    period,
    status: input.status,
    notes: input.notes?.trim() ?? "",
  };
}

export function buildFeeCalculatorPlayerStatusWritableRow(
  headers: string[],
  status: FeeCalculatorPlayerStatusRecord,
) {
  const values: Record<string, string> = {
    id: status.id,
    estado_id: status.id,
    status_id: status.id,
    jugador_id: status.playerId,
    player_id: status.playerId,
    id_jugador: status.playerId,
    jugador: status.playerName,
    nombre: status.playerName,
    nombre_y_apellido: status.playerName,
    name: status.playerName,
    player: status.playerName,
    periodo: status.period,
    period: status.period,
    mes: status.period,
    estado: status.status === "active" ? "activo" : "inactivo",
    status: status.status,
    notas: status.notes,
    notes: status.notes,
    observaciones: status.notes,
    actualizado_en: status.updatedAt,
    updated_at: status.updatedAt,
  };

  return headers.map((header) => values[header] ?? "");
}

function splitPlayerNames(value: string) {
  return value
    .split(/[,;\n]/)
    .map((name) => name.trim())
    .filter(Boolean);
}

function parseAssignedPlayerIds(value: string) {
  const normalized = normalizeText(value);

  if (
    !normalized ||
    ["todos", "todos activos", "todos_activos", "all", "all_active"].includes(normalized)
  ) {
    return [];
  }

  return normalizeAssignedPlayerIds(splitPlayerNames(value));
}

function normalizeAssignedPlayerIds(values: string[] = []) {
  return Array.from(
    new Set(
      values
        .map((value) => value.trim())
        .filter(Boolean)
        .filter((value) => {
          const normalized = normalizeText(value);

          return ![
            "todos",
            "todos activos",
            "todos_activos",
            "all",
            "all_active",
          ].includes(normalized);
        }),
    ),
  );
}

function parseLooseBoolean(value: string, fallback = false) {
  if (!value) {
    return fallback;
  }

  const normalized = normalizeText(value);

  if (["1", "true", "si", "sí", "yes", "activo", "active", "x"].includes(normalized)) {
    return true;
  }

  if (
    ["0", "false", "no", "inactivo", "inactive", "baja", "deleted"].includes(normalized)
  ) {
    return false;
  }

  return fallback;
}

function parsePercentValue(value: string) {
  if (!value) {
    return Number.NaN;
  }

  return parseMoney(value.replace("%", ""));
}

function monthNameToNumber(value: string) {
  const month = normalizeText(value);

  if (/^\d{1,2}$/.test(month)) {
    const parsed = Number(month);

    return parsed >= 1 && parsed <= 12 ? parsed : undefined;
  }

  const months = [
    ["enero", "ene", "january", "jan"],
    ["febrero", "feb", "february"],
    ["marzo", "mar", "march"],
    ["abril", "abr", "april", "apr"],
    ["mayo", "may"],
    ["junio", "jun", "june"],
    ["julio", "jul", "july"],
    ["agosto", "ago", "august", "aug"],
    ["septiembre", "setiembre", "sep", "september"],
    ["octubre", "oct", "october"],
    ["noviembre", "nov", "november"],
    ["diciembre", "dic", "december", "dec"],
  ];
  const index = months.findIndex((aliases) =>
    aliases.some((candidate) => month.startsWith(candidate)),
  );

  return index >= 0 ? index + 1 : undefined;
}

export function parseClubDateTime(value: string) {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  const isoDateTime = trimmed.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2})(?::\d{2})?)?/,
  );

  if (isoDateTime) {
    const [, year, month, day, hour, minute] = isoDateTime;
    const date = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;

    return hour && minute ? `${date}T${hour.padStart(2, "0")}:${minute}` : date;
  }

  const match = trimmed
    .trim()
    .match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::\d{2})?)?/);

  if (match) {
    const [, day, month, rawYear, hour, minute] = match;
    const year = rawYear.length === 2 ? `20${rawYear}` : rawYear;
    const date = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;

    return hour && minute ? `${date}T${hour.padStart(2, "0")}:${minute}` : date;
  }

  return parseDate(value);
}

function normalizeFeeStatus(
  value: string,
  dueDate: string | undefined,
  today: Date,
): FeeStatus {
  const status = normalizeText(value);

  if (["pagada", "pagado", "cobrada", "cobrado", "paid", "pago"].includes(status)) {
    return "paid";
  }

  if (["vencida", "vencido", "morosa", "moroso", "overdue"].includes(status)) {
    return "overdue";
  }

  if (dueDate) {
    const parsedDueDate = new Date(`${dueDate}T00:00:00`);

    if (!Number.isNaN(parsedDueDate.getTime()) && parsedDueDate < today) {
      return "overdue";
    }
  }

  return "pending";
}

function normalizeCashFlowType(value: string, amount: number): CashFlowTransactionType {
  const type = normalizeText(value);

  if (
    [
      "gasto",
      "gastos",
      "expense",
      "expenses",
      "egreso",
      "egresos",
      "salida",
      "pago",
      "compra",
    ].includes(type)
  ) {
    return "expense";
  }

  if (
    ["ingreso", "ingresos", "income", "entrada", "cobro", "cobranza", "venta"].includes(
      type,
    )
  ) {
    return "income";
  }

  return amount < 0 ? "expense" : "income";
}

function normalizeCashFlowScenario(value: string): CashFlowScenario {
  const scenario = normalizeText(value);

  if (
    [
      "draft",
      "borrador",
      "hipotetico",
      "hipotetica",
      "proyeccion",
      "simulacion",
    ].includes(scenario)
  ) {
    return "draft";
  }

  return "real";
}

function parseNumericValue(value: string) {
  const parsed = Number(String(value || "").replace(",", "."));

  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizePeriod(value: string) {
  const trimmed = String(value ?? "").trim();

  if (!trimmed) {
    return undefined;
  }

  const exactPeriod = trimmed.match(/^(\d{4})[-/](\d{1,2})$/);

  if (exactPeriod) {
    const [, year, month] = exactPeriod;

    return `${year}-${month.padStart(2, "0")}`;
  }

  const isoDatePeriod = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);

  if (isoDatePeriod) {
    const [, year, month] = isoDatePeriod;

    return `${year}-${month.padStart(2, "0")}`;
  }

  const numericDatePeriod = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);

  if (numericDatePeriod) {
    const [, first, second, rawYear] = numericDatePeriod;
    const firstNumber = Number(first);
    const secondNumber = Number(second);
    const year = normalizeYear(rawYear);
    const month = firstNumber > 12 || secondNumber > 1 ? secondNumber : firstNumber;

    if (year && month >= 1 && month <= 12) {
      return `${year}-${String(month).padStart(2, "0")}`;
    }
  }

  const monthYear = trimmed.match(/^(\d{1,2})[-/](\d{4})$/);

  if (monthYear) {
    const [, month, year] = monthYear;

    return `${year}-${month.padStart(2, "0")}`;
  }

  const normalized = normalizeText(trimmed)
    .replace(/\bde\b/g, " ")
    .replace(/[.,/_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const namedMonth = normalized.match(
    /(?:^|\s)([a-z]+)\.?\s+(\d{2,4})(?:\s|$)|(?:^|\s)(\d{2,4})\s+([a-z]+)\.?(?:\s|$)/,
  );

  if (namedMonth) {
    const rawMonth = namedMonth[1] ?? namedMonth[4] ?? "";
    const rawYear = namedMonth[2] ?? namedMonth[3] ?? "";
    const month = monthNameToNumber(rawMonth);
    const year = normalizeYear(rawYear);

    if (month && year) {
      return `${year}-${String(month).padStart(2, "0")}`;
    }
  }

  const numericSerial = Number(trimmed);

  if (/^\d+(\.\d+)?$/.test(trimmed) && numericSerial > 20000 && numericSerial < 80000) {
    const serialDate = new Date(Date.UTC(1899, 11, 30 + Math.floor(numericSerial)));

    return `${serialDate.getUTCFullYear()}-${String(serialDate.getUTCMonth() + 1).padStart(2, "0")}`;
  }

  const parsedDate = parseDate(trimmed);

  return getPeriodFromDate(parsedDate);
}

function normalizeYear(value: string) {
  if (!/^\d{2,4}$/.test(value)) {
    return undefined;
  }

  return value.length === 2 ? `20${value}` : value;
}

function getPeriodFromDate(value?: string) {
  if (!value) {
    return undefined;
  }

  const normalized = parseClubDateTime(value);

  if (!normalized) {
    return undefined;
  }

  const date = new Date(normalized.includes("T") ? normalized : `${normalized}T00:00:00`);

  return Number.isNaN(date.getTime()) ? undefined : getCurrentPeriod(date);
}

function getLastYears(count: number) {
  const currentYear = new Date().getFullYear();

  return Array.from({ length: count }, (_, index) => currentYear - (count - 1 - index));
}

function formatFullMonthLabel(period: string) {
  const [year, month] = period.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);

  if (Number.isNaN(date.getTime())) {
    return period;
  }

  return new Intl.DateTimeFormat("es-AR", {
    month: "long",
  }).format(date);
}

export function formatClubFormTimestamp(date: Date) {
  const day = String(date.getDate());
  const month = String(date.getMonth() + 1);
  const year = String(date.getFullYear());
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");

  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

function formatPercent(value: number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 1,
    style: "percent",
  }).format(value);
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function normalizePaymentProvider(value: string): PaymentProvider {
  const provider = normalizeText(value);

  return provider === "stripe" ? "stripe" : "mercado-pago";
}

function normalizePaymentStatus(value: string): PaymentStatus {
  const status = normalizeText(value);

  if (["approved", "aprobado"].includes(status)) {
    return "approved";
  }

  if (["paid", "pagado", "pagada"].includes(status)) {
    return "paid";
  }

  if (["pending", "pendiente", "in_process"].includes(status)) {
    return "pending";
  }

  if (["created", "creado"].includes(status)) {
    return "created";
  }

  if (["rejected", "rechazado"].includes(status)) {
    return "rejected";
  }

  if (["cancelled", "canceled", "cancelado"].includes(status)) {
    return "cancelled";
  }

  if (["refunded", "reembolsado"].includes(status)) {
    return "refunded";
  }

  return "unknown";
}

function compareByUpdatedAtDesc(
  left: { updatedAt: string },
  right: { updatedAt: string },
) {
  return right.updatedAt.localeCompare(left.updatedAt);
}

export function normalizeDatabaseError(error: unknown) {
  if (error instanceof DataServiceError) {
    return error;
  }

  return new DataServiceError(
    "No se pudieron obtener datos desde PostgreSQL.",
    "DATABASE_ERROR",
    error,
  );
}

function buildEmptyMetrics(): DashboardMetric[] {
  return [
    {
      id: "total-players",
      title: "Cantidad de jugadores",
      value: "0",
      detail: "0 registrados",
      tone: "neutral",
    },
    {
      id: "delinquency-rate",
      title: "Morosidad",
      value: "0%",
      detail: "0 jugadores morosos",
      tone: "success",
    },
    {
      id: "monthly-income",
      title: "Ingresos del mes",
      value: formatCurrency(0),
      detail: getCurrentPeriod(),
      tone: "success",
    },
    {
      id: "annual-income",
      title: "Ingresos del año",
      value: formatCurrency(0),
      detail: `Comparativa ${new Date().getFullYear()}`,
      tone: "success",
    },
    {
      id: "new-players",
      title: "Jugadores nuevos",
      value: "0",
      detail: getCurrentPeriod(),
      tone: "neutral",
    },
    {
      id: "dropped-players",
      title: "Jugadores dados de baja",
      value: "0",
      detail: "Mes actual o estado baja",
      tone: "neutral",
    },
  ];
}

export function assertValidPeriod(period: string) {
  if (!/^\d{4}-\d{2}$/.test(period)) {
    throw new DataServiceError(
      "El periodo debe tener formato AAAA-MM.",
      "CONFIGURATION_ERROR",
    );
  }
}

export function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function invalidateDashboardCache() {
  revalidateClubTag("club:dashboard");
  revalidateClubTag("club:player-profile");
}

export function invalidateAccountCache() {
  revalidateClubTag("club:accounts");
}

export function invalidatePremiumCache() {
  revalidateClubTag("club:premium");
  revalidateClubTag("club:notifications");
}

export function invalidatePlayersCache() {
  revalidateClubTag("club:players");
  revalidateClubTag("club:dashboard");
  revalidateClubTag("club:fee-calculator");
  revalidateClubTag("club:player-profile");
  revalidateClubTag("club:cash-flow");
}

export function invalidateTeamsCache() {
  revalidateClubTag("club:teams");
  revalidateClubTag("club:fixture");
}

export function invalidateFeeCalculatorCache() {
  revalidateClubTag("club:fee-calculator");
  revalidateClubTag("club:player-profile");
  revalidateClubTag("club:cash-flow");
}

export function invalidateCashFlowCache() {
  revalidateClubTag("club:cash-flow");
}

export function invalidatePlayerOfMatchCache() {
  revalidateClubTag("club:player-of-match");
  revalidateClubTag("club:account-statistics");
}

export function invalidateFixtureCache() {
  revalidateClubTag("club:fixture");
}

export const directoryCodec = {
  players: {
    headers: playerDirectoryHeaders,
    parse: mapRowsToPlayerDirectoryItems,
    row: buildPlayerDirectoryWritableRow,
  },
  teams: {
    headers: teamProfileHeaders,
    parse: mapRowsToTeamProfiles,
    row: buildTeamProfileWritableRow,
  },
  accounts: {
    headers: [...accountProfileHeaders, "member_number"],
    parse: mapRowsToAccountProfiles,
    row: buildAccountProfileWritableRow,
  },
};

const canonicalFeeHeaders = [
  "id",
  "jugador_id",
  "periodo",
  "monto",
  "estado",
  "vencimiento",
  "fecha_pago",
];

export const financeCodec = {
  costs: {
    headers: feeCalculatorCostHeaders,
    parse: mapRowsToFeeCalculatorCostRecords,
    row: buildFeeCalculatorCostWritableRow,
  },
  actuals: {
    headers: feeCalculatorActualHeaders,
    parse: mapRowsToFeeCalculatorActuals,
    row: buildFeeCalculatorActualWritableRow,
  },
  player_statuses: {
    headers: feeCalculatorPlayerStatusHeaders,
    parse: mapRowsToFeeCalculatorPlayerStatuses,
    row: buildFeeCalculatorPlayerStatusWritableRow,
  },
  cash_flow: {
    headers: cashFlowHeaders,
    parse: (rows: unknown[][]) => mapRowsToCashFlowTransactions(rows, true),
    row: buildCashFlowWritableRow,
  },
  fees: {
    headers: canonicalFeeHeaders,
    parse: mapRowsToFees,
    row: (_headers: string[], fee: FeeRecord) => [
      fee.id,
      fee.playerId,
      fee.period,
      fee.amount,
      fee.status,
      fee.dueDate ?? "",
      fee.paidAt ?? "",
    ],
  },
  payments: {
    headers: paymentHeaders,
    parse: mapRowsToPaymentRecords,
    row: (headers: string[], payment: PaymentRecord) =>
      buildPaymentWritableRow(headers, payment, payment.updatedAt).map((value, index) =>
        headers[index] === "created_at" ? payment.createdAt : value,
      ),
  },
  refund_policy: {
    headers: feeRefundPolicyHeaders,
    parse: mapRowsToRefundPolicy,
    row: (_headers: string[], rule: FeeRefundPolicyRule) => [
      rule.fromPercent,
      rule.toPercent,
      rule.refundPercent,
    ],
  },
};

export const financeImport = {
  mapFormResponsesToPaidFees,
  mergeFeeRecords,
  mapRowsToPlayers,
};

export function mapRowsToFundraisingBenefits(
  rows: unknown[][],
): FundraisingBenefitApplication[] {
  return rowsToRecords(rows).map((record) => ({
    id: pick(record, ["id"]),
    reversalOf: pick(record, ["anula_beneficio_id"]) || undefined,
    fundraisingId: pick(record, ["recaudacion_id"]),
    concept: pick(record, ["concepto"]),
    period: pick(record, ["periodo"]),
    percent: Number(pick(record, ["porcentaje"])),
    createdAt: pick(record, ["creado_en"]),
    allocations: parseFundraisingAllocations(pick(record, ["reparto"])),
    costId: pick(record, ["costo_id"]) || undefined,
    costName: pick(record, ["costo_nombre"]) || undefined,
    costAmounts: JSON.parse(pick(record, ["limites_gasto"]) || "{}") as Record<
      string,
      number
    >,
  }));
}

export const matchesCodec = {
  headers: matchStorageHeaders,
  parse: mapRowsToMatches,
  row: buildMatchStorageRow,
  parseSnapshots: mapRowsToPlayerAttendanceSnapshots,
  summary: buildPlayerAttendanceSummary,
  canonicalize: canonicalizeMatchRecordsPlayers,
  resolvePlayerId(name: string, players: PlayerRecord[]) {
    const keys = buildPlayerLookupKeys(name);
    const matches = players.filter((p) => playerMatchesLookup(p, keys));
    return matches.length === 1 ? matches[0].id : undefined;
  },
};
