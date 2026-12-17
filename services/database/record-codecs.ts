import "server-only";
import type { PlayerSportsProfile } from "@/types/players";
import { parsePreferredFoot, type PreferredFoot } from "@/lib/preferred-foot";

import { getFeeCalculatorHistoryStartPeriod } from "@/lib/fee-calculator/get-history-start-period";
import { findRefundPercent } from "@/lib/fee-calculator/find-refund-percent";
import { getDefaultRefundPolicy } from "@/lib/fee-calculator/get-default-refund-policy";

import { CashFlowInputError } from "@/lib/cash-flow-errors";

import { moneyCents } from "@/lib/player-payment";

import type { AttendanceMatch } from "@/types/match-attendance";
import { inFinanceTransaction } from "@/services/database/finance-store";

import { buildFundraisingLedger, parseFundraisingAllocations } from "@/lib/fundraising";
import type { FundraisingBenefitApplication } from "@/types/fundraising";
import { unstable_expireTag } from "next/cache";

import { parseGoalCountMarker, stripGoalCountMarker } from "@/lib/fixture-goals";
import { getCompetitionStageLabel } from "@/lib/league-competition-label";
import { APP_TEAM_NAME } from "@/lib/league-fixture";
import {
  createTeamProfileId,
  getDefaultTeamShortName,
  normalizeTeamCrestFit,
  sanitizeTeamShortName,
} from "@/lib/team-profiles";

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
  CashFlowConceptBreakdownPoint,
  CashFlowConceptSeries,
  CashFlowData,
  CashFlowMatrixRow,
  CashFlowMetric,
  CashFlowMonthlyPoint,
  CashFlowScenario,
  CashFlowScenarioData,
  CashFlowTransaction,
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
  FeeCalculatorAdjustment,
  FeeCalculatorCost,
  FeeCalculatorCostType,
  FeeCalculatorData,
  FeeCalculatorPlayer,
  FeeMatchDetail,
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
import type {
  PlayerOfMatchData,
  PlayerOfMatchMatch,
  PlayerOfMatchRankings,
  PlayerOfMatchVote,
} from "@/types/player-of-match";
import type {
  PlayerDirectoryItem,
  PlayerDirectoryStatus,
  UpsertPlayerInput,
} from "@/types/players";
import type { TeamProfile, UpsertTeamProfileInput } from "@/types/teams";

export function revalidateClubTag(tag: string) {
  if (inFinanceTransaction()) return;
  try {
    unstable_expireTag(tag);
  } catch {
    // Scripts and tests may run without a Next cache store. A completed data
    // write must not fail just because its derived cache could not be expired.
  }
}

interface SheetRecord {
  [key: string]: string;
}

export interface PlayerRecord {
  id: string;
  name: string;
  category: string;
  dni: string;
  preferredFoot?: PreferredFoot;
  jerseyNumber: string;
  profilePhotoDataUrl: string;
  birthDate: string;
  position: string;
  secondPosition: string;
  phone: string;
  email: string;
  monthlyFee: number;
  observations: string;
  status: string;
  joinedAt?: string;
  leftAt?: string;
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

export interface CashFlowTransactionRecord extends CashFlowTransaction {
  createdAt?: string;
  updatedAt?: string;
}

export interface FinanceCalculationInputs {
  playersRows: unknown[][];
  financialRows: FeeCalculatorRows;
  ledger: ReturnType<typeof buildFundraisingLedger>;
  fees: FeeRecord[];
  account?: Pick<AccountProfile, "userId" | "username" | "playerId">;
  transactions?: CashFlowTransactionRecord[];
}

export interface MatchRecord {
  id: string;
  legacyIds?: string[];
  date: string;
  period: string;
  rival: string;
  sourceType?: LeagueCompetitionKind;
  sourceLabel?: string;
  resultLabel?: string;
  canEdit?: boolean;
  localTeam?: string;
  visitorTeam?: string;
  players: string[];
  participants?: AttendanceMatch["participants"];
  venue: string;
  coachAttended: boolean;
  loadedAt: string;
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

interface PlayerExpenseCredit {
  playerName: string;
  period: string;
  amount: number;
}

export interface FeeCalculatorPlayerStatusRecord {
  id: string;
  playerId: string;
  playerName: string;
  period: string;
  status: PlayerDirectoryStatus;
  notes: string;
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

const PLAYER_PROFILE_SEASON_START_DATE = "2026-08-11";

const PLAYER_OF_MATCH_VOTING_WINDOW_DAYS = 4;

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

export const teamProfileHeaders = [
  "id",
  "nombre",
  "nombre_corto",
  "escudo",
  "escudo_zoom",
  "escudo_x",
  "escudo_y",
  "actualizado_en",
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

export const playerDirectoryHeaders = [
  "id",
  "nombre",
  "telefono",
  "email",
  "categoria",
  "dni",
  "pie_habil",
  "numero_camiseta",
  "foto_perfil",
  "fecha_nacimiento",
  "posicion",
  "segunda_posicion",
  "observaciones",
  "estado",
  "fecha_alta",
  "fecha_baja",
  "creado_en",
  "actualizado_en",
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

const MAX_PROFILE_PHOTO_DATA_URL_LENGTH = 45000;

const PROFILE_PHOTO_DATA_URL_PATTERN = /^data:image\/(png|jpeg|webp);base64,/;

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

export function mapRowsToPlayers(rows: unknown[][]): PlayerRecord[] {
  return rowsToRecords(rows).map((record, index) => {
    const name = pick(record, [
      "nombre_y_apellido",
      "nombre_apellido",
      "nombre",
      "name",
      "jugador",
      "player",
    ]);

    return {
      id:
        pick(record, [
          "id",
          "jugador_id",
          "id_jugador",
          "player_id",
          "socio_id",
          "id_socio",
        ]) ||
        name ||
        `player-${index + 1}`,
      name: name || `Jugador ${index + 1}`,
      category:
        pick(record, ["categoria", "category", "division", "equipo"]) || "Sin categoria",
      dni: pick(record, ["dni", "documento", "document_number", "numero_documento"]),
      preferredFoot: parsePreferredFoot(pick(record, ["pie_habil"])),
      jerseyNumber: pick(record, [
        "numero_camiseta",
        "camiseta",
        "dorsal",
        "jersey_number",
        "shirt_number",
        "numero",
      ]),
      profilePhotoDataUrl: sanitizeProfilePhotoDataUrl(
        pick(record, ["foto_perfil", "profile_photo", "profile_photo_data_url"]),
      ),
      birthDate:
        parseDate(
          pick(record, [
            "fecha_nacimiento",
            "nacimiento",
            "birth_date",
            "date_of_birth",
            "cumpleanos",
          ]),
        ) ?? "",
      position: pick(record, ["posicion", "position", "puesto"]),
      secondPosition: pick(record, [
        "segunda_posicion",
        "posicion_secundaria",
        "second_position",
        "secondary_position",
        "segundo_puesto",
      ]),
      phone:
        normalizeClubPhone(pick(record, ["telefono", "phone", "whatsapp", "celular"])) ||
        "-",
      email: pick(record, ["email", "correo", "mail", "correo_electronico"]),
      monthlyFee: parseMoney(
        pick(record, ["cuota", "monto_mensual", "monthly_fee", "importe"]),
      ),
      observations:
        pick(record, ["observaciones", "observacion", "notas", "notes"]) || "-",
      status: normalizeText(pick(record, ["estado", "status"])),
      joinedAt: parseDate(
        pick(record, [
          "fecha_alta",
          "alta",
          "fecha_ingreso",
          "ingreso",
          "joined_at",
          "created_at",
          "fecha_registro",
        ]),
      ),
      leftAt: parseDate(
        pick(record, [
          "fecha_baja",
          "baja",
          "fecha_egreso",
          "egreso",
          "left_at",
          "deleted_at",
        ]),
      ),
    };
  });
}

export function mapRowsToPlayerDirectoryItems(rows: unknown[][]): PlayerDirectoryItem[] {
  return rowsToRecords(rows)
    .map((record, index) => {
      const name = pick(record, [
        "nombre_y_apellido",
        "nombre_apellido",
        "nombre",
        "name",
        "jugador",
        "player",
      ]).trim();

      if (!name) {
        return null;
      }

      const id =
        pick(record, ["id", "jugador_id", "id_jugador", "player_id"]) ||
        createClubPlayerId(name) ||
        `player-${index + 1}`;
      const leftAt = parseDate(
        pick(record, ["fecha_baja", "baja", "left_at", "deleted_at"]),
      );
      const status = normalizePlayerDirectoryStatus(
        pick(record, ["estado", "status"]),
        leftAt,
      );
      const createdAt =
        parseDateTime(pick(record, ["creado_en", "created_at", "created"])) ?? "";
      const updatedAt =
        parseDateTime(
          pick(record, ["actualizado_en", "updated_at", "updated", "modificado"]),
        ) || createdAt;

      return {
        id,
        name,
        phone: pick(record, ["telefono", "phone", "whatsapp", "celular"]),
        email: pick(record, ["email", "correo", "mail", "correo_electronico"]),
        category:
          pick(record, ["categoria", "category", "division", "equipo"]) || "Plantel",
        dni: pick(record, ["dni", "documento", "document_number", "numero_documento"]),
        preferredFoot: parsePreferredFoot(pick(record, ["pie_habil"])),
        jerseyNumber: pick(record, [
          "numero_camiseta",
          "camiseta",
          "dorsal",
          "jersey_number",
          "shirt_number",
          "numero",
        ]),
        profilePhotoDataUrl: sanitizeProfilePhotoDataUrl(
          pick(record, ["foto_perfil", "profile_photo", "profile_photo_data_url"]),
        ),
        birthDate:
          parseDate(
            pick(record, [
              "fecha_nacimiento",
              "nacimiento",
              "birth_date",
              "date_of_birth",
              "cumpleanos",
            ]),
          ) ?? "",
        position: pick(record, ["posicion", "position", "puesto"]),
        secondPosition: pick(record, [
          "segunda_posicion",
          "posicion_secundaria",
          "second_position",
          "secondary_position",
          "segundo_puesto",
        ]),
        notes: pick(record, ["observaciones", "observacion", "notas", "notes"]),
        status,
        joinedAt:
          parseDate(
            pick(record, ["fecha_alta", "alta", "fecha_ingreso", "ingreso", "joined_at"]),
          ) || createdAt.slice(0, 10),
        leftAt: status === "inactive" ? leftAt || "" : "",
        createdAt,
        updatedAt,
      } satisfies PlayerDirectoryItem;
    })
    .filter((player) => player !== null)
    .sort((left, right) => left.name.localeCompare(right.name, "es"));
}

export function mapRowsToTeamProfiles(rows: unknown[][]): TeamProfile[] {
  return rowsToRecords(rows)
    .map((record, index) => {
      const name = pick(record, [
        "nombre",
        "name",
        "equipo",
        "team",
        "team_name",
        "nombre_equipo",
      ]).trim();

      if (!name) {
        return null;
      }

      const id =
        pick(record, ["id", "equipo_id", "team_id"]) ||
        createTeamProfileId(name) ||
        `team-${index + 1}`;
      const shortName =
        sanitizeTeamShortName(
          pick(record, [
            "nombre_corto",
            "short_name",
            "alias",
            "display_name",
            "nombre_placa",
          ]),
        ) || getDefaultTeamShortName(name);
      const crestFit = normalizeTeamCrestFit({
        offsetX: pickNumber(record, [
          "escudo_x",
          "escudo_offset_x",
          "crest_x",
          "crest_offset_x",
          "logo_x",
          "logo_offset_x",
        ]),
        offsetY: pickNumber(record, [
          "escudo_y",
          "escudo_offset_y",
          "crest_y",
          "crest_offset_y",
          "logo_y",
          "logo_offset_y",
        ]),
        zoom: pickNumber(record, ["escudo_zoom", "crest_zoom", "logo_zoom", "zoom"]),
      });

      return {
        id,
        name,
        shortName,
        crestDataUrl: sanitizeTeamCrestDataUrl(
          pick(record, ["escudo", "crest", "logo", "shield", "foto"]),
        ),
        crestOffsetX: crestFit.offsetX,
        crestOffsetY: crestFit.offsetY,
        crestZoom: crestFit.zoom,
        updatedAt:
          parseDateTime(
            pick(record, ["actualizado_en", "updated_at", "updated", "modificado"]),
          ) ?? "",
      } satisfies TeamProfile;
    })
    .filter((team): team is TeamProfile => Boolean(team))
    .sort((left, right) => left.name.localeCompare(right.name, "es"));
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

function sanitizeProfilePhotoDataUrl(value?: string) {
  const dataUrl = value?.trim() ?? "";

  if (!dataUrl) {
    return "";
  }

  if (dataUrl.length > MAX_PROFILE_PHOTO_DATA_URL_LENGTH) {
    return "";
  }

  if (!PROFILE_PHOTO_DATA_URL_PATTERN.test(dataUrl)) {
    return "";
  }

  return dataUrl;
}

function sanitizeTeamCrestDataUrl(value?: string) {
  return sanitizeProfilePhotoDataUrl(value);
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

export function buildPlayerAttendanceSummary(
  player: PlayerRecord,
  matches: MatchRecord[],
): PlayerAttendanceSummary {
  const seasonStartDate = PLAYER_PROFILE_SEASON_START_DATE;
  const seasonYear = Number(seasonStartDate.slice(0, 4));
  const today = getArgentinaTodayIsoDate();
  const normalizedPlayerName = normalizeClubPlayerName(player.name);
  const seasonMatches = matches.filter(
    (match) => match.date >= seasonStartDate && match.date <= today,
  );
  const attendanceMatches = seasonMatches.filter((match) => match.players.length > 0);
  const hasAttendance = (match: MatchRecord) =>
    match.players.some((name) => normalizeClubPlayerName(name) === normalizedPlayerName);
  const attendedMatches = attendanceMatches.filter(hasAttendance);
  const currentStreak = [...attendanceMatches]
    .sort((left, right) => right.date.localeCompare(left.date))
    .reduce(
      (streak, match) => {
        if (streak.done) {
          return streak;
        }

        const attended = hasAttendance(match);

        return attended
          ? { count: streak.count + 1, done: false }
          : { ...streak, done: true };
      },
      { count: 0, done: false },
    ).count;
  const bestStreak = [...attendanceMatches]
    .sort((left, right) => left.date.localeCompare(right.date))
    .reduce(
      (streak, match) => {
        if (!hasAttendance(match)) {
          return { best: streak.best, current: 0 };
        }

        const current = streak.current + 1;

        return {
          best: Math.max(streak.best, current),
          current,
        };
      },
      { best: 0, current: 0 },
    ).best;
  const lastAttendance = [...attendedMatches].sort((left, right) =>
    right.date.localeCompare(left.date),
  )[0];

  return {
    attendedMatches: attendedMatches.length,
    attendanceRate:
      attendanceMatches.length > 0
        ? attendedMatches.length / attendanceMatches.length
        : 0,
    bestStreak,
    calculatedAt: new Date().toISOString(),
    currentStreak,
    lastAttendanceDate: lastAttendance?.date ?? "",
    lastAttendanceRival: lastAttendance?.rival ?? "",
    seasonStartDate,
    seasonYear,
    totalMatches: attendanceMatches.length,
  };
}

function createEmptyPlayerAttendanceSummary(): PlayerAttendanceSummary {
  return {
    attendedMatches: 0,
    attendanceRate: 0,
    bestStreak: 0,
    calculatedAt: new Date().toISOString(),
    currentStreak: 0,
    lastAttendanceDate: "",
    lastAttendanceRival: "",
    seasonStartDate: PLAYER_PROFILE_SEASON_START_DATE,
    seasonYear: Number(PLAYER_PROFILE_SEASON_START_DATE.slice(0, 4)),
    totalMatches: 0,
  };
}

export function countPlayerOfMatchWins(
  player: PlayerRecord,
  matches: PlayerOfMatchMatch[],
) {
  const playerKey = normalizeClubPlayerName(player.name);

  return matches.filter((match) => {
    const winner = match.results.find((result) => result.rank === 1);

    return (
      match.votingStatus === "closed" &&
      winner &&
      normalizeClubPlayerName(winner.playerName) === playerKey
    );
  }).length;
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

export function normalizePlayerInput(
  input: UpsertPlayerInput,
  existingIds: Set<string>,
  now: string,
  targetId?: string,
  existing?: PlayerDirectoryItem,
): PlayerDirectoryItem {
  const name = input.name.trim();
  const id =
    targetId ||
    input.id?.trim() ||
    createUniqueClubPlayerId(createClubPlayerId(name) || "player", existingIds);
  const status = input.status ?? existing?.status ?? "active";

  return {
    id,
    name,
    phone: input.phone?.trim() ?? existing?.phone ?? "",
    email: input.email?.trim() ?? existing?.email ?? "",
    category: input.category?.trim() || existing?.category || "Plantel",
    dni: input.dni?.trim() ?? existing?.dni ?? "",
    preferredFoot: input.preferredFoot ?? existing?.preferredFoot ?? "",
    jerseyNumber: input.jerseyNumber?.trim() ?? existing?.jerseyNumber ?? "",
    profilePhotoDataUrl:
      input.profilePhotoDataUrl === undefined
        ? (existing?.profilePhotoDataUrl ?? "")
        : sanitizeProfilePhotoDataUrl(input.profilePhotoDataUrl),
    birthDate: input.birthDate
      ? (parseDate(input.birthDate) ?? existing?.birthDate ?? "")
      : (existing?.birthDate ?? ""),
    position: input.position?.trim() ?? existing?.position ?? "",
    secondPosition: input.secondPosition?.trim() ?? existing?.secondPosition ?? "",
    notes: input.notes?.trim() ?? existing?.notes ?? "",
    status,
    joinedAt: existing?.joinedAt || now.slice(0, 10),
    leftAt: status === "inactive" ? existing?.leftAt || now.slice(0, 10) : "",
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}

export function buildPlayerDirectoryWritableRow(
  headers: string[],
  player: PlayerDirectoryItem,
) {
  const values: Record<string, string> = {
    id: player.id,
    jugador_id: player.id,
    id_jugador: player.id,
    player_id: player.id,
    nombre: player.name,
    nombre_y_apellido: player.name,
    nombre_apellido: player.name,
    name: player.name,
    jugador: player.name,
    player: player.name,
    telefono: player.phone,
    phone: player.phone,
    whatsapp: player.phone,
    celular: player.phone,
    email: player.email,
    correo: player.email,
    mail: player.email,
    correo_electronico: player.email,
    categoria: player.category,
    category: player.category,
    division: player.category,
    equipo: player.category,
    dni: player.dni,
    documento: player.dni,
    document_number: player.dni,
    numero_documento: player.dni,
    pie_habil: player.preferredFoot ?? "",
    numero_camiseta: player.jerseyNumber,
    camiseta: player.jerseyNumber,
    dorsal: player.jerseyNumber,
    jersey_number: player.jerseyNumber,
    shirt_number: player.jerseyNumber,
    foto_perfil: player.profilePhotoDataUrl,
    profile_photo: player.profilePhotoDataUrl,
    profile_photo_data_url: player.profilePhotoDataUrl,
    fecha_nacimiento: player.birthDate,
    nacimiento: player.birthDate,
    birth_date: player.birthDate,
    date_of_birth: player.birthDate,
    cumpleanos: player.birthDate,
    posicion: player.position,
    position: player.position,
    puesto: player.position,
    segunda_posicion: player.secondPosition,
    posicion_secundaria: player.secondPosition,
    second_position: player.secondPosition,
    secondary_position: player.secondPosition,
    segundo_puesto: player.secondPosition,
    observaciones: player.notes,
    observacion: player.notes,
    notas: player.notes,
    notes: player.notes,
    estado: player.status === "active" ? "activo" : "inactivo",
    status: player.status,
    fecha_alta: player.joinedAt,
    alta: player.joinedAt,
    joined_at: player.joinedAt,
    fecha_baja: player.leftAt,
    baja: player.leftAt,
    left_at: player.leftAt,
    creado_en: player.createdAt,
    created_at: player.createdAt,
    actualizado_en: player.updatedAt,
    updated_at: player.updatedAt,
  };

  return headers.map((header) => values[normalizeHeader(header)] ?? "");
}

export function normalizeTeamProfileInput(
  input: UpsertTeamProfileInput,
  now: string,
  targetId?: string,
  existing?: TeamProfile,
): TeamProfile {
  const name = input.name.trim();
  const id = targetId || input.id?.trim() || createTeamProfileId(name) || "equipo";
  const shortName =
    sanitizeTeamShortName(input.shortName ?? "") ||
    existing?.shortName ||
    getDefaultTeamShortName(name);
  const crestFit = normalizeTeamCrestFit({
    offsetX: input.crestOffsetX ?? existing?.crestOffsetX,
    offsetY: input.crestOffsetY ?? existing?.crestOffsetY,
    zoom: input.crestZoom ?? existing?.crestZoom,
  });

  return {
    id,
    name,
    shortName,
    crestDataUrl:
      input.crestDataUrl === undefined
        ? (existing?.crestDataUrl ?? "")
        : sanitizeTeamCrestDataUrl(input.crestDataUrl),
    crestOffsetX: crestFit.offsetX,
    crestOffsetY: crestFit.offsetY,
    crestZoom: crestFit.zoom,
    updatedAt: now,
  };
}

export function buildTeamProfileWritableRow(headers: string[], team: TeamProfile) {
  const values: Record<string, string> = {
    id: team.id,
    equipo_id: team.id,
    team_id: team.id,
    nombre: team.name,
    name: team.name,
    equipo: team.name,
    team: team.name,
    team_name: team.name,
    nombre_equipo: team.name,
    nombre_corto: team.shortName,
    short_name: team.shortName,
    alias: team.shortName,
    display_name: team.shortName,
    nombre_placa: team.shortName,
    escudo: team.crestDataUrl,
    crest: team.crestDataUrl,
    logo: team.crestDataUrl,
    shield: team.crestDataUrl,
    foto: team.crestDataUrl,
    escudo_zoom: String(team.crestZoom),
    crest_zoom: String(team.crestZoom),
    logo_zoom: String(team.crestZoom),
    zoom: String(team.crestZoom),
    escudo_x: String(team.crestOffsetX),
    escudo_offset_x: String(team.crestOffsetX),
    crest_x: String(team.crestOffsetX),
    crest_offset_x: String(team.crestOffsetX),
    logo_x: String(team.crestOffsetX),
    logo_offset_x: String(team.crestOffsetX),
    escudo_y: String(team.crestOffsetY),
    escudo_offset_y: String(team.crestOffsetY),
    crest_y: String(team.crestOffsetY),
    crest_offset_y: String(team.crestOffsetY),
    logo_y: String(team.crestOffsetY),
    logo_offset_y: String(team.crestOffsetY),
    actualizado_en: team.updatedAt,
    updated_at: team.updatedAt,
    updated: team.updatedAt,
    modificado: team.updatedAt,
  };

  return headers.map((header) => values[normalizeHeader(header)] ?? "");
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
        participantPlayerIds: parseFundraisingAllocations(
          pick(record, ["reparto_recaudacion"]),
        ).map((item) => item.playerId),
        fundraisingAllocations: parseFundraisingAllocations(
          pick(record, ["reparto_recaudacion"]),
        ),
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
  return mapRowsToFeeCalculatorCostRecords(rows)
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

export function isEditablePlayerOfMatchRecord(match: MatchRecord) {
  return Boolean(match.canEdit && match.sourceType === "friendly");
}

export function getPlayerOfMatchRecordIdSet(match: MatchRecord) {
  return new Set([match.id, ...(match.legacyIds ?? [])].filter(Boolean));
}

export function findPlayerOfMatchRecordById(matches: MatchRecord[], matchId: string) {
  return matches.find((match) => getPlayerOfMatchRecordIdSet(match).has(matchId));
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

function getPlayerOfMatchSourceLabel(kind: LeagueCompetitionKind) {
  return {
    cup: "Copa",
    friendly: "Amistoso",
    league: "Liga",
  }[kind];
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

export function isPlayerOfMatchVoteFromVoter(
  vote: PlayerOfMatchVote,
  voterLookupKeys: Set<string>,
) {
  return lookupSetsIntersect(
    buildPlayerLookupKeys(vote.voterUserId, vote.voterPlayerId, vote.voterName),
    voterLookupKeys,
  );
}

export function buildPlayerOfMatchData({
  accountProfiles,
  cachedAt,
  currentPlayerId,
  currentUserId,
  matches,
  message,
  players,
  revalidateSeconds,
  status,
  votes,
  voterVotes,
}: {
  accountProfiles: AccountProfileRecord[];
  cachedAt: string;
  currentPlayerId?: string;
  currentUserId: string;
  matches: MatchRecord[];
  message?: string;
  players: PlayerRecord[];
  revalidateSeconds: number;
  status: PlayerOfMatchData["source"]["status"];
  votes: PlayerOfMatchVote[];
  voterVotes: PlayerOfMatchVote[];
}): PlayerOfMatchData {
  const playerPhotoMap = buildPlayerOfMatchPhotoMap(matches, accountProfiles, players);
  const formattedMatches = [...matches]
    .sort((left, right) => right.date.localeCompare(left.date))
    .map<PlayerOfMatchMatch>((match) => {
      const votingWindow = getPlayerOfMatchVotingWindow(match);
      const matchIds = getPlayerOfMatchRecordIdSet(match);
      const matchVotes = votes.filter((vote) => matchIds.has(vote.matchId));
      const sourceType = match.sourceType ?? "league";

      return {
        id: match.id,
        title: `MVP vs ${match.rival}`,
        date: match.date,
        period: match.period,
        rival: match.rival,
        sourceType,
        sourceLabel: match.sourceLabel ?? getPlayerOfMatchSourceLabel(sourceType),
        resultLabel: match.resultLabel ?? "Pendiente",
        players: match.players,
        results: buildPlayerOfMatchResults(match, matchVotes, playerPhotoMap),
        totalVotes: matchVotes.reduce((total, vote) => {
          const points = getPlayerOfMatchVotePoints(vote);

          return total + points.first + points.second;
        }, 0),
        totalVoters: matchVotes.length,
        canEdit: isEditablePlayerOfMatchRecord(match),
        userVote: voterVotes.find((vote) => matchIds.has(vote.matchId)),
        votingEndsAt: votingWindow.endsAt,
        votingStartsAt: votingWindow.startsAt,
        votingStatus: votingWindow.status,
      };
    });
  const rankings = buildPlayerOfMatchRankings({
    accountProfiles,
    currentPlayerId,
    currentUserId,
    formattedMatches,
    matches,
    players,
  });

  return {
    matches: formattedMatches,
    rankings,
    emptyState: {
      title:
        status === "error"
          ? "No se pudo cargar la votacion"
          : "Todavia no hay partidos para votar",
      description:
        status === "error"
          ? (message ?? "Revisá la conexión con PostgreSQL.")
          : "Cuando el fixture o el formulario de partidos tengan fecha, rival y jugadores, van a aparecer aca.",
    },
    source: {
      provider: "postgresql",
      status,
      message:
        message ??
        (formattedMatches.length > 0
          ? "Partidos, fixture y votos obtenidos correctamente."
          : "PostgreSQL conectado, sin partidos cargados para votar."),
      cachedAt,
      revalidateSeconds,
    },
  };
}

function buildPlayerOfMatchRankings({
  accountProfiles,
  currentPlayerId,
  currentUserId,
  formattedMatches,
  matches,
  players,
}: {
  accountProfiles: AccountProfileRecord[];
  currentPlayerId?: string;
  currentUserId: string;
  formattedMatches: PlayerOfMatchMatch[];
  matches: MatchRecord[];
  players: PlayerRecord[];
}): PlayerOfMatchRankings {
  const playerNames = [
    ...players.map((player) => player.name),
    ...matches.flatMap((match) => match.players),
  ];
  const photoMap = buildPlayerPhotoMap(playerNames, accountProfiles, players);
  const playersByNameKey = new Map(
    players.map((player) => [normalizeClubPlayerName(player.name), player]),
  );
  const rankingNames = new Map<string, string>();

  playerNames.forEach((name) => {
    const key = normalizeClubPlayerName(name);

    if (key && !rankingNames.has(key)) {
      rankingNames.set(key, name);
    }
  });

  const mvpRows = [...rankingNames.entries()].map(([key, playerName]) => ({
    firstPlaces: 0,
    photoDataUrl: photoMap.get(key),
    playerId: playersByNameKey.get(key)?.id,
    playerName,
    rank: 0,
    secondPlaces: 0,
    thirdPlaces: 0,
    totalPodiums: 0,
  }));
  const mvpRowsByKey = new Map(
    mvpRows.map((row) => [normalizeClubPlayerName(row.playerName), row]),
  );

  formattedMatches
    .filter((match) => match.votingStatus === "closed" && match.totalVotes > 0)
    .forEach((match) => {
      match.results
        .filter((result) => result.rank <= 3 && result.points > 0)
        .forEach((result) => {
          const key = normalizeClubPlayerName(result.playerName);
          const row = mvpRowsByKey.get(key);

          if (!row) {
            return;
          }

          if (result.rank === 1) {
            row.firstPlaces += 1;
          } else if (result.rank === 2) {
            row.secondPlaces += 1;
          } else if (result.rank === 3) {
            row.thirdPlaces += 1;
          }

          row.totalPodiums += 1;
        });
    });

  const mvp = mvpRows
    .filter((row) => row.totalPodiums > 0)
    .sort(
      (left, right) =>
        right.totalPodiums - left.totalPodiums ||
        right.firstPlaces - left.firstPlaces ||
        right.secondPlaces - left.secondPlaces ||
        right.thirdPlaces - left.thirdPlaces ||
        left.playerName.localeCompare(right.playerName, "es"),
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
  const attendanceSummaries = players.map((player) => ({
    player,
    summary: buildPlayerAttendanceSummary(player, matches),
  }));
  const streaks = attendanceSummaries
    .map(({ player, summary }) => ({
      currentStreak: summary.currentStreak,
      lastAttendanceDate: summary.lastAttendanceDate,
      lastAttendanceRival: summary.lastAttendanceRival,
      photoDataUrl: photoMap.get(normalizeClubPlayerName(player.name)),
      playerId: player.id,
      playerName: player.name,
      rank: 0,
    }))
    .sort(
      (left, right) =>
        right.currentStreak - left.currentStreak ||
        right.lastAttendanceDate.localeCompare(left.lastAttendanceDate) ||
        left.playerName.localeCompare(right.playerName, "es"),
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
  const historicalStreaks = attendanceSummaries
    .map(({ player, summary }) => ({
      bestStreak: summary.bestStreak,
      photoDataUrl: photoMap.get(normalizeClubPlayerName(player.name)),
      playerId: player.id,
      playerName: player.name,
      rank: 0,
    }))
    .filter((row) => row.bestStreak > 0)
    .sort(
      (left, right) =>
        right.bestStreak - left.bestStreak ||
        left.playerName.localeCompare(right.playerName, "es"),
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
  const attendance = attendanceSummaries
    .map(({ player, summary }) => ({
      attendanceRate: summary.attendanceRate,
      attendedMatches: summary.attendedMatches,
      photoDataUrl: photoMap.get(normalizeClubPlayerName(player.name)),
      playerId: player.id,
      playerName: player.name,
      rank: 0,
      totalMatches: summary.totalMatches,
    }))
    .sort(
      (left, right) =>
        right.attendanceRate - left.attendanceRate ||
        right.attendedMatches - left.attendedMatches ||
        right.totalMatches - left.totalMatches ||
        left.playerName.localeCompare(right.playerName, "es"),
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
  const currentProfile = accountProfiles.find(
    (profile) => profile.userId === currentUserId,
  );
  const currentLookupKeys = buildPlayerLookupKeys(
    currentPlayerId,
    currentUserId,
    currentProfile?.name,
    currentProfile?.username,
  );
  const currentPlayer = players.find((player) =>
    playerMatchesLookup(player, currentLookupKeys),
  );
  const currentStreak = currentPlayer
    ? streaks.find((row) => row.playerId === currentPlayer.id)
    : undefined;
  const currentAttendance = currentPlayer
    ? attendance.find((row) => row.playerId === currentPlayer.id)
    : undefined;

  return {
    attendance,
    currentPlayer:
      currentPlayer && currentAttendance
        ? {
            attendanceRank: currentAttendance.rank,
            attendanceRate: currentAttendance.attendanceRate,
            attendedMatches: currentAttendance.attendedMatches,
            bestStreak:
              historicalStreaks.find((row) => row.playerId === currentPlayer.id)
                ?.bestStreak ?? 0,
            currentStreak: currentStreak?.currentStreak ?? 0,
            photoDataUrl:
              currentStreak?.photoDataUrl ??
              photoMap.get(normalizeClubPlayerName(currentPlayer.name)),
            playerId: currentPlayer.id,
            playerName: currentPlayer.name,
            streakRank: currentStreak?.rank,
            totalMatches: currentAttendance.totalMatches,
          }
        : undefined,
    historicalStreaks,
    mvp,
    streaks,
  };
}

function getPlayerOfMatchVotePoints(vote: PlayerOfMatchVote) {
  if (vote.voterRole === "coach") {
    return {
      first: 4,
      second: 2,
    };
  }

  if (vote.voterRole === "fan") {
    return {
      first: 1,
      second: 1,
    };
  }

  return {
    first: 2,
    second: 1,
  };
}

function buildPlayerOfMatchResults(
  match: MatchRecord,
  votes: PlayerOfMatchVote[],
  playerPhotoMap: Map<string, string>,
) {
  const pointCounts = new Map<string, number>();
  const firstVoteCounts = new Map<string, number>();
  const voteCounts = new Map<string, number>();
  const playerNamesByKey = new Map<string, string>();

  match.players.forEach((player) => {
    const key = normalizeClubPlayerName(player);

    firstVoteCounts.set(key, 0);
    pointCounts.set(key, 0);
    voteCounts.set(key, 0);
    playerNamesByKey.set(key, player);
  });

  votes.forEach((vote) => {
    const votePoints = getPlayerOfMatchVotePoints(vote);

    [
      { playerName: vote.firstVotePlayerName, points: votePoints.first },
      { playerName: vote.secondVotePlayerName, points: votePoints.second },
    ].forEach(({ playerName, points }) => {
      const key = normalizeClubPlayerName(playerName);

      if (!voteCounts.has(key)) {
        return;
      }

      pointCounts.set(key, (pointCounts.get(key) ?? 0) + points);
      voteCounts.set(key, (voteCounts.get(key) ?? 0) + 1);
    });

    const firstVoteKey = normalizeClubPlayerName(vote.firstVotePlayerName);

    if (firstVoteCounts.has(firstVoteKey)) {
      firstVoteCounts.set(firstVoteKey, (firstVoteCounts.get(firstVoteKey) ?? 0) + 1);
    }
  });

  return [...voteCounts.entries()]
    .map(([key, votesCount]) => ({
      playerName: playerNamesByKey.get(key) ?? key,
      photoDataUrl: playerPhotoMap.get(key),
      points: pointCounts.get(key) ?? 0,
      rank: 0,
      votes: votesCount,
    }))
    .sort((left, right) => {
      if (right.points !== left.points) {
        return right.points - left.points;
      }

      const firstVoteDifference =
        (firstVoteCounts.get(normalizeClubPlayerName(right.playerName)) ?? 0) -
        (firstVoteCounts.get(normalizeClubPlayerName(left.playerName)) ?? 0);

      if (firstVoteDifference !== 0) {
        return firstVoteDifference;
      }

      if (right.votes !== left.votes) {
        return right.votes - left.votes;
      }

      return left.playerName.localeCompare(right.playerName, "es");
    })
    .map((result, index) => ({
      ...result,
      rank: index + 1,
    }));
}

function buildPlayerOfMatchPhotoMap(
  matches: MatchRecord[],
  accountProfiles: AccountProfileRecord[],
  players: PlayerRecord[],
) {
  return buildPlayerPhotoMap(
    matches.flatMap((match) => match.players),
    accountProfiles,
    players,
  );
}

export function buildPlayerPhotoMap(
  playerNames: string[],
  accountProfiles: AccountProfileRecord[],
  players: PlayerRecord[] = [],
) {
  const playerKeys = new Set(playerNames.map(normalizeClubPlayerName).filter(Boolean));
  const photos = new Map<string, string>();

  players.forEach((player) => {
    if (!player.profilePhotoDataUrl) {
      return;
    }

    const candidates = buildProfilePhotoCandidates([
      player.name,
      player.id,
      createClubPlayerId(player.name),
    ]);

    candidates.forEach((candidate) => {
      if (playerKeys.has(candidate) && !photos.has(candidate)) {
        photos.set(candidate, player.profilePhotoDataUrl);
      }
    });
  });

  accountProfiles.forEach((profile) => {
    if (!profile.profilePhotoDataUrl) {
      return;
    }

    const candidates = buildProfilePhotoCandidates([
      profile.name,
      profile.userId,
      profile.username,
      createClubPlayerId(profile.name),
      createClubPlayerId(profile.userId),
      createClubPlayerId(profile.username),
    ]);

    candidates.forEach((candidate) => {
      if (playerKeys.has(candidate) && !photos.has(candidate)) {
        photos.set(candidate, profile.profilePhotoDataUrl);
      }
    });
  });

  return photos;
}

function buildProfilePhotoCandidates(values: string[]) {
  return values.flatMap((value) => [
    normalizeClubPlayerName(value),
    normalizeClubPlayerName(value.replace(/[-_]+/g, " ")),
  ]);
}

function getPlayerOfMatchVotingWindow(match: MatchRecord) {
  const startsAtDate = parseVotingStartDate(match.loadedAt) ?? new Date();
  const safeStartDate = !Number.isNaN(startsAtDate.getTime()) ? startsAtDate : new Date();
  const endsAtDate = getArgentinaMidnightAfterDays(
    safeStartDate,
    PLAYER_OF_MATCH_VOTING_WINDOW_DAYS,
  );
  const now = Date.now();
  const hasEnoughPlayers = match.players.length >= 2;
  const status: PlayerOfMatchMatch["votingStatus"] =
    !hasEnoughPlayers || now < safeStartDate.getTime()
      ? "scheduled"
      : now <= endsAtDate.getTime()
        ? "open"
        : "closed";

  return {
    endsAt: endsAtDate.toISOString(),
    isOpen: status === "open",
    startsAt: safeStartDate.toISOString(),
    status,
  };
}

function parseVotingStartDate(value: string) {
  if (!value) {
    return undefined;
  }

  const date = value.includes("T")
    ? new Date(value)
    : new Date(`${value}T00:00:00-03:00`);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

function getArgentinaMidnightAfterDays(date: Date, days: number) {
  const dateIso = getArgentinaDateIso(date);
  const [year, month, day] = dateIso.split("-").map(Number);
  const nextDate = new Date(Date.UTC(year, month - 1, day + days, 12));
  const nextDateIso = getArgentinaDateIso(nextDate);

  return new Date(`${nextDateIso}T00:00:00-03:00`);
}

function getArgentinaDateIso(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
  }).formatToParts(date);
  const values = new Map(parts.map((part) => [part.type, part.value]));

  return `${values.get("year")}-${values.get("month")}-${values.get("day")}`;
}

export function isPlayerOfMatchVotingOpen(match: MatchRecord) {
  return getPlayerOfMatchVotingWindow(match).isOpen;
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

export function findMatchPlayerName(players: string[], value: string) {
  const normalizedValue = normalizeClubPlayerName(value);

  return players.find((player) => normalizeClubPlayerName(player) === normalizedValue);
}

export function canonicalizeMatchRecordsPlayers(
  matches: MatchRecord[],
  playerRecords: PlayerRecord[],
) {
  if (matches.length === 0) {
    return matches;
  }

  const resolvePlayerName = createMatchPlayerNameResolver(playerRecords);

  return matches.map((match) => {
    const players = uniquePlayerNames(match.players.map(resolvePlayerName));
    const didChange =
      players.length !== match.players.length ||
      players.some((playerName, index) => playerName !== match.players[index]);

    return didChange ? { ...match, players } : match;
  });
}

export function createMatchPlayerNameResolver(playerRecords: PlayerRecord[]) {
  const candidatesByKey = buildMatchPlayerCandidatesByKey(playerRecords);

  return (value: string) => {
    const cleanedValue = cleanMatchPlayerNameToken(value);

    if (!cleanedValue || candidatesByKey.size === 0) {
      return cleanedValue;
    }

    const matches = new Map<string, PlayerRecord>();

    for (const key of buildPlayerLookupKeys(value, cleanedValue)) {
      const candidates = candidatesByKey.get(key);

      if (!candidates) {
        continue;
      }

      for (const candidate of candidates.values()) {
        matches.set(getPlayerRecordLookupId(candidate), candidate);
      }
    }

    if (matches.size === 1) {
      const [player] = matches.values();

      return player.name;
    }

    return cleanedValue;
  };
}

function buildMatchPlayerCandidatesByKey(playerRecords: PlayerRecord[]) {
  const candidatesByKey = new Map<string, Map<string, PlayerRecord>>();
  const aliasOwnersByKey = new Map<string, Set<string>>();
  const aliasValuesByPlayerKey = new Map<string, string[]>();

  for (const player of playerRecords) {
    const playerKey = getPlayerRecordLookupId(player);

    if (!playerKey) {
      continue;
    }

    for (const key of buildPlayerLookupKeys(
      player.id,
      player.name,
      createClubPlayerId(player.name),
    )) {
      addPlayerCandidate(candidatesByKey, key, player);
    }

    const aliasValues = buildMatchPlayerNameAliases(player.name);

    aliasValuesByPlayerKey.set(playerKey, aliasValues);

    for (const aliasValue of aliasValues) {
      for (const aliasKey of buildPlayerLookupKeys(aliasValue)) {
        const owners = aliasOwnersByKey.get(aliasKey) ?? new Set<string>();

        owners.add(playerKey);
        aliasOwnersByKey.set(aliasKey, owners);
      }
    }
  }

  for (const player of playerRecords) {
    const playerKey = getPlayerRecordLookupId(player);
    const aliasValues = aliasValuesByPlayerKey.get(playerKey) ?? [];

    for (const aliasValue of aliasValues) {
      for (const aliasKey of buildPlayerLookupKeys(aliasValue)) {
        if ((aliasOwnersByKey.get(aliasKey)?.size ?? 0) === 1) {
          addPlayerCandidate(candidatesByKey, aliasKey, player);
        }
      }
    }
  }

  return candidatesByKey;
}

function addPlayerCandidate(
  candidatesByKey: Map<string, Map<string, PlayerRecord>>,
  key: string,
  player: PlayerRecord,
) {
  const normalizedKey = String(key).trim();

  if (!normalizedKey) {
    return;
  }

  const candidates =
    candidatesByKey.get(normalizedKey) ?? new Map<string, PlayerRecord>();

  candidates.set(getPlayerRecordLookupId(player), player);
  candidatesByKey.set(normalizedKey, candidates);
}

function getPlayerRecordLookupId(player: PlayerRecord) {
  return (
    player.id || createClubPlayerId(player.name) || normalizeClubPlayerName(player.name)
  );
}

function buildMatchPlayerNameAliases(name: string) {
  const cleanedName = cleanMatchPlayerNameToken(name);
  const parts = cleanedName.split(/\s+/).filter(Boolean);
  const aliases = new Set<string>();

  if (parts.length < 2) {
    return [];
  }

  const firstName = parts[0];
  const lastName = parts[parts.length - 1];
  const givenNames = parts.slice(0, -1).join(" ");

  aliases.add(firstName);
  aliases.add(lastName);
  aliases.add(givenNames);
  aliases.add(`${lastName} ${givenNames}`);
  aliases.add(`${lastName} ${firstName}`);

  if (parts.length > 2) {
    aliases.add(parts.slice(0, 2).join(" "));
    aliases.add(parts.slice(-2).join(" "));
    aliases.add(`${parts.slice(-2).join(" ")} ${givenNames}`);
  }

  aliases.delete(cleanedName);

  return [...aliases].filter(Boolean);
}

function cleanMatchPlayerNameToken(value: string) {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/^[\s#]*(?:\d+|[a-z])[\).:-]\s+/i, "")
    .replace(/^[-*]\s+/, "")
    .replace(/\s+/g, " ")
    .trim();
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

export function buildFeeCalculatorData({
  period,
  players,
  costs,
  actuals,
  playerStatuses,
  refundPolicy,
  matches,
  expenseCredits,
  benefitDiscounts = {},
  status,
  message,
  cachedAt,
  revalidateSeconds,
}: {
  period: string;
  players: PlayerRecord[];
  costs: FeeCalculatorCost[];
  actuals: FeeCalculatorActual[];
  playerStatuses: FeeCalculatorPlayerStatusRecord[];
  refundPolicy: FeeRefundPolicyRule[];
  matches: MatchRecord[];
  expenseCredits: Array<PlayerExpenseCredit & { period: string }>;
  benefitDiscounts?: Record<string, number>;
  status: FeeCalculatorData["source"]["status"];
  message: string;
  cachedAt: string;
  revalidateSeconds: number;
}): FeeCalculatorData {
  const previousPeriod = getPreviousPeriod(period);
  const playerStatusMap = buildFeeCalculatorPlayerStatusMap(playerStatuses, period);
  const calculatorPlayers = players.map((player) =>
    mapPlayerToFeeCalculatorPlayer(player, playerStatusMap),
  );
  const activePlayerIds = new Set(
    calculatorPlayers
      .filter((player) => player.status === "active")
      .map((player) => player.id),
  );
  const activePlayers = players.filter((player) => activePlayerIds.has(player.id));
  const activeCosts = costs.filter((cost) => cost.active);
  const currentPeriodCosts = activeCosts.filter((cost) =>
    isCostActiveForPeriod(cost, period),
  );
  const historyStartPeriod = getFeeCalculatorHistoryStartPeriod(
    activeCosts,
    actuals,
    previousPeriod,
  );
  const actualPeriods = buildPeriodRange(
    getPreviousPeriod(historyStartPeriod),
    previousPeriod,
  );
  const effectiveActuals = actualPeriods.reduce(
    (mergedActuals, actualPeriod) =>
      mergeInferredFeeCalculatorActuals(
        activeCosts,
        mergedActuals,
        matches,
        actualPeriod,
      ),
    actuals,
  );
  const adjustments = buildFeeCalculatorAdjustments(
    activeCosts,
    effectiveActuals,
    previousPeriod,
  );
  const previousQuotaWithAdjustmentsAndRefundsByPlayer =
    buildQuotaWithAdjustmentsAndRefundsByPlayerForPeriod({
      period: previousPeriod,
      players,
      costs: activeCosts,
      actuals: effectiveActuals,
      playerStatuses,
      refundPolicy,
      matches,
    });
  const previousPeriodMatches = matches.filter(
    (match) => match.period === previousPeriod,
  );
  const quotaDefinition = getFeeCalculatorQuotaDefinition({
    activeCosts,
    actuals,
    currentPeriod: period,
    effectiveActuals,
    previousPeriod,
    previousPeriodMatches,
  });
  const totalMatchesPreviousPeriod = previousPeriodMatches.length;
  const totalLocalMatchesPreviousPeriod =
    previousPeriodMatches.filter(isLocalMatch).length;
  const coachHoursPreviousPeriod =
    previousPeriodMatches.filter((match) => match.coachAttended).length * 3;
  const plannedCurrentQuota = calculateBaseQuotaForPeriod(
    activeCosts,
    effectiveActuals,
    period,
    "forecast",
  );
  const previousPeriodBaseQuota = calculateAppBaseQuotaForPeriod(
    activeCosts,
    effectiveActuals,
    previousPeriod,
  );
  const previousCostVariance = adjustments
    .filter((adjustment) => adjustment.type !== "custom")
    .reduce((total, adjustment) => total + adjustment.variance, 0);
  const baseQuota = Math.max(plannedCurrentQuota + previousCostVariance, 0);
  const additionalQuota =
    currentPeriodCosts
      .filter((cost) => cost.type === "custom")
      .reduce(
        (total, cost) =>
          total +
          calculateCostShare(cost, activeCosts, effectiveActuals, period, "forecast"),
        0,
      ) +
    adjustments
      .filter((adjustment) => adjustment.type === "custom")
      .reduce((total, adjustment) => total + adjustment.variance, 0);
  const calculations = activePlayers.map((player) => {
    const wasInactivePreviousPeriod = wasPlayerInactiveForPeriod(
      player,
      playerStatuses,
      previousPeriod,
    );
    const plannedCurrentQuota = calculatePlayerBaseQuotaForPeriod(
      activeCosts,
      effectiveActuals,
      period,
      "forecast",
      player,
    );
    const previousCostVariance = wasInactivePreviousPeriod
      ? 0
      : calculatePlayerCostVarianceForPeriod(
          activeCosts,
          effectiveActuals,
          previousPeriod,
          player,
        );
    const baseQuota = Math.max(plannedCurrentQuota + previousCostVariance, 0);
    const previousBaseQuota = calculatePlayerAppBaseQuotaForPeriod(
      activeCosts,
      effectiveActuals,
      previousPeriod,
      player,
    );

    return buildPlayerFeeCalculation({
      player,
      period,
      previousPeriod,
      baseQuota,
      additionalQuota: calculatePlayerAdditionalQuotaForPeriod(
        activeCosts,
        effectiveActuals,
        period,
        player,
        wasInactivePreviousPeriod,
      ),
      benefitDiscount: benefitDiscounts[player.id] ?? 0,
      plannedCurrentQuota,
      previousBaseQuota,
      previousQuotaWithAdjustmentsAndRefunds:
        getPlayerQuotaValue(previousQuotaWithAdjustmentsAndRefundsByPlayer, player) ??
        previousBaseQuota,
      previousCostVariance,
      matches,
      refundPolicy,
      expenseCredits,
      totalMatchesPreviousPeriod,
      skipPreviousPeriodEffects: wasInactivePreviousPeriod,
    });
  });

  return {
    period,
    previousPeriod,
    costs,
    actuals: effectiveActuals,
    adjustments,
    players: calculatorPlayers,
    refundPolicy,
    playerCalculations: calculations,
    matchSummaries: calculations.map((calculation) =>
      buildFeePlayerMatchSummary(calculation, previousPeriodMatches),
    ),
    summary: {
      period,
      previousPeriod,
      quotaStatus: quotaDefinition.status,
      quotaStatusReasons: quotaDefinition.reasons,
      plannedCurrentQuota,
      previousBaseQuota: previousPeriodBaseQuota,
      previousCostVariance,
      baseQuota,
      additionalQuota,
      activeCosts: currentPeriodCosts.length,
      players: activePlayers.length,
      totalMatchesPreviousPeriod,
      totalLocalMatchesPreviousPeriod,
      coachHoursPreviousPeriod,
    },
    emptyState: {
      title: status === "ready" ? "Calculador de cuota" : "Calculador sin costos",
      description:
        status === "ready"
          ? "Cuotas calculadas con costos, asistencia, devoluciones y gastos."
          : "Cargá los costos mensuales para calcular la cuota base y la cuota por jugador.",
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

function buildPlayerFeeCalculation({
  player,
  period,
  previousPeriod,
  baseQuota,
  additionalQuota,
  benefitDiscount,
  plannedCurrentQuota,
  previousBaseQuota,
  previousQuotaWithAdjustmentsAndRefunds,
  previousCostVariance,
  matches,
  refundPolicy,
  expenseCredits,
  totalMatchesPreviousPeriod,
  skipPreviousPeriodEffects,
}: {
  player: PlayerRecord;
  period: string;
  previousPeriod: string;
  baseQuota: number;
  additionalQuota: number;
  benefitDiscount: number;
  plannedCurrentQuota: number;
  previousBaseQuota: number;
  previousQuotaWithAdjustmentsAndRefunds: number;
  previousCostVariance: number;
  matches: MatchRecord[];
  refundPolicy: FeeRefundPolicyRule[];
  expenseCredits: Array<PlayerExpenseCredit & { period: string }>;
  totalMatchesPreviousPeriod: number;
  skipPreviousPeriodEffects?: boolean;
}): FeePlayerCalculation {
  const normalizedPlayerName = normalizeClubPlayerName(player.name);
  const playerMatches = getPlayerMatchesForPeriod(player, matches, previousPeriod);
  const playedMatches = playerMatches.length;
  const attendanceRate =
    totalMatchesPreviousPeriod > 0 ? playedMatches / totalMatchesPreviousPeriod : 0;
  const effectiveBaseQuota = skipPreviousPeriodEffects ? plannedCurrentQuota : baseQuota;
  const effectivePreviousQuota = skipPreviousPeriodEffects
    ? 0
    : previousQuotaWithAdjustmentsAndRefunds;
  const refundBase = skipPreviousPeriodEffects ? 0 : previousBaseQuota;
  const refundPercent =
    refundBase > 0 ? findRefundPercent(refundPolicy, attendanceRate * 100) : 0;
  const refundAmount = refundBase * (refundPercent / 100);
  const expenseCredit = skipPreviousPeriodEffects
    ? 0
    : expenseCredits
        .filter(
          (credit) =>
            credit.period === previousPeriod &&
            normalizeClubPlayerName(credit.playerName) === normalizedPlayerName,
        )
        .reduce((total, credit) => total + credit.amount, 0);
  const quotaWithAdjustmentsAndRefunds = Math.max(
    effectiveBaseQuota - refundAmount + additionalQuota,
    0,
  );
  const finalQuota = Math.max(
    quotaWithAdjustmentsAndRefunds - expenseCredit - benefitDiscount,
    0,
  );

  return {
    playerId: player.id,
    playerName: player.name,
    currentPeriod: period,
    previousPeriod,
    baseQuota: effectiveBaseQuota,
    additionalQuota,
    benefitDiscount,
    plannedCurrentQuota,
    previousBaseQuota: skipPreviousPeriodEffects ? 0 : previousBaseQuota,
    previousQuotaWithAdjustmentsAndRefunds: effectivePreviousQuota,
    previousCostVariance: skipPreviousPeriodEffects ? 0 : previousCostVariance,
    refundPercent,
    refundAmount,
    quotaWithAdjustmentsAndRefunds,
    expenseCredit,
    finalQuota,
    attendanceRate,
    playedMatches,
    totalMatches: totalMatchesPreviousPeriod,
    matches: playerMatches,
  };
}

function buildQuotaWithAdjustmentsAndRefundsByPlayerForPeriod({
  period,
  players,
  costs,
  actuals,
  playerStatuses,
  refundPolicy,
  matches,
}: {
  period: string;
  players: PlayerRecord[];
  costs: FeeCalculatorCost[];
  actuals: FeeCalculatorActual[];
  playerStatuses: FeeCalculatorPlayerStatusRecord[];
  refundPolicy: FeeRefundPolicyRule[];
  matches: MatchRecord[];
}) {
  const previousPeriod = getPreviousPeriod(period);
  const activePlayers = getActivePlayersForPeriod(players, playerStatuses, period);
  const periodMatches = matches.filter((match) => match.period === previousPeriod);
  const quotasByPlayer = new Map<string, number>();

  for (const player of activePlayers) {
    const wasInactivePreviousPeriod = wasPlayerInactiveForPeriod(
      player,
      playerStatuses,
      previousPeriod,
    );
    const baseQuota = wasInactivePreviousPeriod
      ? calculatePlayerBaseQuotaForPeriod(costs, actuals, period, "forecast", player)
      : calculatePlayerAppBaseQuotaForPeriod(costs, actuals, period, player);
    const refundBase = wasInactivePreviousPeriod
      ? 0
      : calculatePlayerAppBaseQuotaForPeriod(costs, actuals, previousPeriod, player);
    const playerMatches = getPlayerMatchesForPeriod(player, matches, previousPeriod);
    const attendanceRate =
      periodMatches.length > 0 ? playerMatches.length / periodMatches.length : 0;
    const refundPercent =
      refundBase > 0 ? findRefundPercent(refundPolicy, attendanceRate * 100) : 0;
    const additionalQuota = calculatePlayerAdditionalQuotaForPeriod(
      costs,
      actuals,
      period,
      player,
      wasInactivePreviousPeriod,
    );
    setPlayerQuotaValue(
      quotasByPlayer,
      player,
      Math.max(baseQuota - refundBase * (refundPercent / 100) + additionalQuota, 0),
    );
  }

  return quotasByPlayer;
}

function getPlayerMatchesForPeriod(
  player: PlayerRecord,
  matches: MatchRecord[],
  period: string,
) {
  const normalizedPlayerName = normalizeClubPlayerName(player.name);

  return matches
    .filter(
      (match) =>
        match.period === period &&
        match.players.some(
          (name) => normalizeClubPlayerName(name) === normalizedPlayerName,
        ),
    )
    .map<FeeMatchDetail>((match) => ({
      date: match.date,
      rival: match.rival,
    }));
}

function getPlayerQuotaValue(
  quotasByPlayer: Map<string, number> | undefined,
  player: PlayerRecord,
) {
  if (!quotasByPlayer) {
    return undefined;
  }

  return (
    quotasByPlayer.get(player.id) ??
    quotasByPlayer.get(normalizeClubPlayerName(player.name))
  );
}

function setPlayerQuotaValue(
  quotasByPlayer: Map<string, number>,
  player: PlayerRecord,
  value: number,
) {
  quotasByPlayer.set(player.id, value);

  const normalizedPlayerName = normalizeClubPlayerName(player.name);

  if (normalizedPlayerName) {
    quotasByPlayer.set(normalizedPlayerName, value);
  }
}

function buildFeePlayerMatchSummary(
  calculation: FeePlayerCalculation,
  periodMatches: MatchRecord[],
): FeePlayerMatchSummary {
  const normalizedPlayerName = normalizeClubPlayerName(calculation.playerName);
  const presentMatches: FeeMatchDetail[] = [];
  const absentMatches: FeeMatchDetail[] = [];

  for (const match of periodMatches) {
    const attended = match.players.some(
      (name) => normalizeClubPlayerName(name) === normalizedPlayerName,
    );
    const detail = {
      date: match.date,
      rival: match.rival,
    };

    if (attended) {
      presentMatches.push(detail);
    } else {
      absentMatches.push(detail);
    }
  }

  return {
    playerId: calculation.playerId,
    playerName: calculation.playerName,
    period: calculation.previousPeriod,
    playedMatches: presentMatches.length,
    totalMatches: periodMatches.length,
    attendanceRate:
      periodMatches.length > 0 ? presentMatches.length / periodMatches.length : 0,
    matches: presentMatches,
    absentMatches,
  };
}

function mapPlayerToFeeCalculatorPlayer(
  player: PlayerRecord,
  statusMap: Map<string, PlayerDirectoryStatus>,
): FeeCalculatorPlayer {
  const status = getFeeCalculatorPlayerStatus(player, statusMap);

  return {
    id: player.id,
    name: player.name,
    category: player.category,
    status,
  };
}

function getFeeCalculatorPlayerStatus(
  player: PlayerRecord,
  statusMap: Map<string, PlayerDirectoryStatus>,
) {
  const lookupKeys = buildPlayerLookupKeys(
    player.id,
    player.name,
    player.email,
    player.phone,
  );

  for (const key of lookupKeys) {
    const status = statusMap.get(key);

    if (status) {
      return status;
    }
  }

  return "active";
}

function buildFeeCalculatorPlayerStatusMap(
  playerStatuses: FeeCalculatorPlayerStatusRecord[],
  period: string,
) {
  return playerStatuses
    .filter((status) => status.period === period)
    .reduce<Map<string, PlayerDirectoryStatus>>((map, status) => {
      map.set(status.playerId, status.status);

      for (const key of buildPlayerLookupKeys(status.playerId, status.playerName)) {
        map.set(key, status.status);
      }

      return map;
    }, new Map());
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

export function calculateExpectedFeeIncomeForCashFlow(data: FeeCalculatorData) {
  return (
    data.playerCalculations.reduce(
      (cents, calculation) => cents + moneyCents(calculation.finalQuota),
      0,
    ) / 100
  );
}

export function buildCashFlowData({
  period,
  transactions,
  draftTransactions,
  feeIncomeByPeriod,
  status,
  message,
  cachedAt,
  revalidateSeconds,
}: {
  period: string;
  transactions: CashFlowTransactionRecord[];
  draftTransactions: CashFlowTransactionRecord[];
  feeIncomeByPeriod: Map<string, number>;
  status: CashFlowData["source"]["status"];
  message: string;
  cachedAt: string;
  revalidateSeconds: number;
}): CashFlowData {
  const realScenario = buildCashFlowScenarioData({
    period,
    scenario: "real",
    transactions,
    feeIncomeByPeriod,
  });
  const draftScenario = buildCashFlowScenarioData({
    period,
    scenario: "draft",
    transactions: draftTransactions,
    feeIncomeByPeriod,
  });

  return {
    ...realScenario,
    period,
    draft: draftScenario,
    source: {
      provider: "postgresql",
      status,
      message,
      cachedAt,
      revalidateSeconds,
    },
  };
}

function buildCashFlowScenarioData({
  period,
  scenario,
  transactions,
  feeIncomeByPeriod,
}: {
  period: string;
  scenario: CashFlowScenario;
  transactions: CashFlowTransactionRecord[];
  feeIncomeByPeriod: Map<string, number>;
}): CashFlowScenarioData {
  const projectionPeriods = getCashFlowProjectionPeriods(period);
  const annualPeriods = getYearPeriods(period);
  const chartPeriods = Array.from(
    new Set([...projectionPeriods, ...annualPeriods]),
  ).sort();
  const ledgerPeriods = getCashFlowLedgerPeriods(period);
  const expandedTransactions = expandCashFlowTransactions(
    transactions.filter((transaction) => !isPlayerPaidExpenseTransaction(transaction)),
    ledgerPeriods,
  );
  const feeTransactions = buildFeeIncomeTransactions(feeIncomeByPeriod);
  const projectedTransactions = [...expandedTransactions, ...feeTransactions];
  const monthlySeries = buildCashFlowMonthlySeries(projectedTransactions, chartPeriods);
  const monthlyOpeningBalance = calculateCashFlowOpeningBalance(
    projectedTransactions,
    projectionPeriods[0] ?? period,
  );
  const annualOpeningBalance = calculateCashFlowOpeningBalance(
    projectedTransactions,
    annualPeriods[0] ?? period,
  );
  const currentManualTransactions = expandedTransactions.filter(
    (transaction) => transaction.period === period,
  );
  const expectedFeeIncome = feeIncomeByPeriod.get(period) ?? 0;
  const additionalIncome = sumCashFlow(currentManualTransactions, "income");
  const currentIncome = expectedFeeIncome + additionalIncome;
  const currentExpenses = sumCashFlow(currentManualTransactions, "expense");
  const currentBalance = currentIncome - currentExpenses;
  const currentOpeningBalance = calculateCashFlowOpeningBalance(
    projectedTransactions,
    period,
  );
  const currentCashBalance = currentOpeningBalance + currentBalance;
  const isDraft = scenario === "draft";

  return {
    scenario,
    metrics: buildCashFlowMetrics({
      currentIncome,
      currentExpenses,
      currentBalance,
      currentCashBalance,
      currentPeriod: period,
      expectedFeeIncome,
      additionalIncome,
    }),
    charts: {
      monthly: buildCashFlowMonthlyChart(
        projectedTransactions,
        period,
        monthlySeries,
        projectionPeriods,
        monthlyOpeningBalance,
      ),
      annual: buildCashFlowMonthlyChart(
        projectedTransactions,
        period,
        monthlySeries,
        annualPeriods,
        annualOpeningBalance,
      ),
      monthlySeries,
      conceptBreakdown: buildCashFlowConceptBreakdown(projectedTransactions, period),
      matrixRows: buildCashFlowMatrixRows(projectedTransactions, annualPeriods),
    },
    transactions,
    expectedFeeIncome,
    additionalIncome,
    additionalExpenses: currentExpenses,
    emptyState: {
      title: isDraft ? "Cash Flow borrador" : "Cash Flow",
      description: isDraft
        ? "Escenario hipotetico para probar ingresos y gastos sin tocar el cashflow real."
        : "Vista financiera de cuotas esperadas, ingresos, gastos, balance y saldo.",
    },
  };
}

export function buildFallbackCashFlowData({
  period,
  status,
  message,
  cachedAt,
  revalidateSeconds,
}: {
  period: string;
  status: CashFlowData["source"]["status"];
  message: string;
  cachedAt: string;
  revalidateSeconds: number;
}): CashFlowData {
  const realScenario = buildFallbackCashFlowScenarioData(period, "real");
  const draftScenario = buildFallbackCashFlowScenarioData(period, "draft");

  return {
    ...realScenario,
    period,
    draft: draftScenario,
    source: {
      provider: "postgresql",
      status,
      message,
      cachedAt,
      revalidateSeconds,
    },
  };
}

function buildFallbackCashFlowScenarioData(
  period: string,
  scenario: CashFlowScenario,
): CashFlowScenarioData {
  return {
    scenario,
    metrics: buildCashFlowMetrics({
      currentIncome: 0,
      currentExpenses: 0,
      currentBalance: 0,
      currentCashBalance: 0,
      currentPeriod: period,
      expectedFeeIncome: 0,
      additionalIncome: 0,
    }),
    charts: {
      monthly: buildCashFlowMonthlyChart([], period, []),
      annual: buildCashFlowMonthlyChart([], period, [], getYearPeriods(period)),
      monthlySeries: [],
      conceptBreakdown: [],
      matrixRows: [],
    },
    transactions: [],
    expectedFeeIncome: 0,
    additionalIncome: 0,
    additionalExpenses: 0,
    emptyState: {
      title:
        scenario === "draft" ? "Cash Flow borrador sin datos" : "Cash Flow sin datos",
      description:
        scenario === "draft"
          ? "Crea movimientos hipoteticos para armar una proyeccion borrador."
          : "Cargá movimientos en Caja para ver informacion financiera.",
    },
  };
}

function buildCashFlowMetrics({
  currentIncome,
  currentExpenses,
  currentBalance,
  currentCashBalance,
  currentPeriod,
  expectedFeeIncome,
  additionalIncome,
}: {
  currentIncome: number;
  currentExpenses: number;
  currentBalance: number;
  currentCashBalance: number;
  currentPeriod: string;
  expectedFeeIncome: number;
  additionalIncome: number;
}): CashFlowMetric[] {
  return [
    {
      id: "income",
      title: "Ingresos",
      value: formatCurrency(currentIncome),
      detail: `${formatCurrency(expectedFeeIncome)} cuotas + ${formatCurrency(additionalIncome)} extra`,
      tone: "success",
    },
    {
      id: "expenses",
      title: "Gastos",
      value: formatCurrency(currentExpenses),
      detail: formatPeriodLabel(currentPeriod),
      tone: currentExpenses > 0 ? "warning" : "neutral",
    },
    {
      id: "balance",
      title: "Balance",
      value: formatCurrency(currentBalance),
      detail: "Ingresos menos gastos",
      tone: currentBalance < 0 ? "danger" : "success",
    },
    {
      id: "cash",
      title: "Saldo",
      value: formatCurrency(currentCashBalance),
      detail: `Saldo final de ${formatPeriodLabel(currentPeriod)}`,
      tone: currentCashBalance < 0 ? "danger" : "neutral",
    },
  ];
}

const cashFlowExpenseColors = [
  "#c10202",
  "#f4ce0f",
  "#8b1a1a",
  "#b45309",
  "#be123c",
  "#7f1d1d",
  "#64748b",
];

const maxCashFlowExpenseSeries = 6;

const otherExpensesKey = "expense_otros_gastos";

function buildCashFlowMonthlySeries(
  transactions: CashFlowTransactionRecord[],
  periods: string[],
): CashFlowConceptSeries[] {
  const periodSet = new Set(periods);
  const totalsByKey = transactions
    .filter(
      (transaction) =>
        transaction.type === "expense" && periodSet.has(transaction.period),
    )
    .reduce<
      Map<
        string,
        {
          label: string;
          total: number;
        }
      >
    >((totals, transaction) => {
      const key = getCashFlowExpenseKey(transaction.concept);
      const current = totals.get(key);

      totals.set(key, {
        label: current?.label ?? transaction.concept,
        total: (current?.total ?? 0) + transaction.amount,
      });

      return totals;
    }, new Map());
  const sorted = Array.from(totalsByKey.entries()).sort(
    ([, left], [, right]) => right.total - left.total,
  );
  const topSeries = sorted
    .slice(0, maxCashFlowExpenseSeries)
    .map<CashFlowConceptSeries>(([key, item], index) => ({
      key,
      label: item.label,
      type: "expense",
      color: cashFlowExpenseColors[index % cashFlowExpenseColors.length],
    }));

  if (sorted.length > maxCashFlowExpenseSeries) {
    topSeries.push({
      key: otherExpensesKey,
      label: "Otros gastos",
      type: "expense",
      color: cashFlowExpenseColors[cashFlowExpenseColors.length - 1],
    });
  }

  return topSeries;
}

function buildCashFlowMonthlyChart(
  transactions: CashFlowTransactionRecord[],
  selectedPeriod = getCurrentPeriod(),
  expenseSeries: CashFlowConceptSeries[],
  periods = getCashFlowProjectionPeriods(selectedPeriod),
  openingCashBalance = 0,
): CashFlowMonthlyPoint[] {
  const expenseSeriesKeys = new Set(expenseSeries.map((series) => series.key));
  const hasOtherExpenses = expenseSeriesKeys.has(otherExpensesKey);
  let cashBalance = openingCashBalance;

  return periods.map((period) => {
    const periodTransactions = transactions.filter(
      (transaction) => transaction.period === period,
    );
    const feeIncome = periodTransactions
      .filter(
        (transaction) =>
          transaction.source === "fee-calculator" && transaction.type === "income",
      )
      .reduce((total, transaction) => total + transaction.amount, 0);
    const additionalIncome = sumCashFlow(periodTransactions, "income") - feeIncome;
    const ingresos = sumCashFlow(periodTransactions, "income");
    const gastos = sumCashFlow(periodTransactions, "expense");
    const balance = ingresos - gastos;
    const openingCashBalance = cashBalance;
    cashBalance += balance;
    const expenseValues = expenseSeries.reduce<Record<string, number>>(
      (values, series) => {
        values[series.key] = 0;

        return values;
      },
      {},
    );

    periodTransactions
      .filter((transaction) => transaction.type === "expense")
      .forEach((transaction) => {
        const key = getCashFlowExpenseKey(transaction.concept);
        const targetKey =
          expenseSeriesKeys.has(key) || !hasOtherExpenses ? key : otherExpensesKey;

        if (targetKey in expenseValues) {
          expenseValues[targetKey] += transaction.amount;
        }
      });

    return {
      period,
      label: formatPeriodLabel(period),
      feeIncome,
      additionalIncome,
      ingresos,
      gastos,
      balance,
      openingCashBalance,
      cashBalance,
      negativeCashBalance: cashBalance < 0 ? cashBalance : null,
      ...expenseValues,
    };
  });
}

function buildCashFlowConceptBreakdown(
  transactions: CashFlowTransactionRecord[],
  period: string,
): CashFlowConceptBreakdownPoint[] {
  const conceptMap = transactions
    .filter((transaction) => transaction.period === period)
    .reduce<
      Map<
        string,
        {
          amount: number;
          concept: string;
          type: CashFlowTransactionType;
        }
      >
    >((items, transaction) => {
      const concept =
        transaction.source === "fee-calculator" && transaction.type === "income"
          ? "Cuotas de jugadores"
          : transaction.concept;
      const key = `${transaction.type}:${normalizeHeader(concept) || "sin_concepto"}`;
      const current = items.get(key);

      items.set(key, {
        amount: (current?.amount ?? 0) + transaction.amount,
        concept: current?.concept ?? concept,
        type: transaction.type,
      });

      return items;
    }, new Map());

  return Array.from(conceptMap.values())
    .map<CashFlowConceptBreakdownPoint>((item) => ({
      concept: item.concept,
      type: item.type,
      amount: item.amount,
      signedAmount: item.type === "income" ? item.amount : -item.amount,
    }))
    .sort((left, right) => {
      if (left.type !== right.type) {
        return left.type === "income" ? -1 : 1;
      }

      return right.amount - left.amount;
    });
}

function buildCashFlowMatrixRows(
  transactions: CashFlowTransactionRecord[],
  periods: string[],
): CashFlowMatrixRow[] {
  const valuesByKey = transactions.reduce<
    Map<
      string,
      {
        concept: string;
        type: CashFlowTransactionType;
        values: Record<string, number>;
      }
    >
  >((rows, transaction) => {
    if (!periods.includes(transaction.period)) {
      return rows;
    }

    const concept =
      transaction.source === "fee-calculator" && transaction.type === "income"
        ? "Cuotas jugadores"
        : transaction.concept;
    const key = `${transaction.type}:${normalizeHeader(concept) || "sin_concepto"}`;
    const current = rows.get(key) ?? {
      concept,
      type: transaction.type,
      values: Object.fromEntries(periods.map((period) => [period, 0])),
    };

    current.values[transaction.period] =
      (current.values[transaction.period] ?? 0) + transaction.amount;
    rows.set(key, current);

    return rows;
  }, new Map());

  return Array.from(valuesByKey.values()).sort((left, right) => {
    if (left.type !== right.type) {
      return left.type === "income" ? -1 : 1;
    }

    if (left.concept === "Cuotas jugadores") {
      return -1;
    }

    if (right.concept === "Cuotas jugadores") {
      return 1;
    }

    const leftTotal = periods.reduce(
      (total, period) => total + (left.values[period] ?? 0),
      0,
    );
    const rightTotal = periods.reduce(
      (total, period) => total + (right.values[period] ?? 0),
      0,
    );

    return rightTotal - leftTotal || left.concept.localeCompare(right.concept, "es");
  });
}

function getCashFlowExpenseKey(concept: string) {
  return `expense_${normalizeHeader(concept) || "sin_concepto"}`;
}

function calculateCashFlowOpeningBalance(
  transactions: CashFlowTransactionRecord[],
  firstPeriod: string,
) {
  return transactions
    .filter((transaction) => transaction.period < firstPeriod)
    .reduce((total, transaction) => {
      return (
        total + (transaction.type === "income" ? transaction.amount : -transaction.amount)
      );
    }, 0);
}

function expandCashFlowTransactions(
  transactions: CashFlowTransactionRecord[],
  periods: string[],
): CashFlowTransactionRecord[] {
  const periodSet = new Set(periods);

  return transactions.flatMap((transaction) => {
    const transactionPeriods = transaction.repeatsMonthly
      ? getPeriodsBetween(transaction.startPeriod, transaction.endPeriod)
      : [transaction.period];

    return transactionPeriods
      .filter((period) => periodSet.has(period))
      .map((period) => ({
        ...transaction,
        id:
          transaction.repeatsMonthly && period !== transaction.period
            ? `${transaction.id}-${period}`
            : transaction.id,
        period,
        date: getCashFlowDateForPeriod(transaction.date, period),
      }));
  });
}

function buildFeeIncomeTransactions(
  feeIncomeByPeriod: Map<string, number>,
): CashFlowTransactionRecord[] {
  return Array.from(feeIncomeByPeriod.entries())
    .filter(([, amount]) => amount > 0)
    .map(([period, amount]) => ({
      id: `fee-income-${period}`,
      date: `${period}-01`,
      period,
      type: "income",
      concept: "Cuotas calculadas",
      amount,
      repeatsMonthly: false,
      startPeriod: period,
      endPeriod: period,
      notes: "Ingreso esperado calculado desde el calculador de cuota.",
      active: true,
      source: "fee-calculator",
      scenario: "real",
    }));
}

export function buildFeeCalculatorOperatingCostCashFlowTransactions({
  costs,
  actuals,
  sourcePeriods,
  targetPeriods,
}: {
  costs: FeeCalculatorCost[];
  actuals: FeeCalculatorActual[];
  sourcePeriods: string[];
  targetPeriods: Set<string>;
}): CashFlowTransactionRecord[] {
  return sourcePeriods
    .flatMap((sourcePeriod) =>
      costs
        .filter((cost) => isCostActiveForPeriod(cost, sourcePeriod))
        .flatMap((cost) => {
          const autoActualKind = getAutoActualCostKind(cost);

          if (autoActualKind !== "court" && autoActualKind !== "coach") {
            return [];
          }

          const actualUnits = findActualUnitsForCost(cost, costs, actuals, sourcePeriod);

          if (typeof actualUnits !== "number" || actualUnits <= 0) {
            return [];
          }

          const paymentPeriod =
            autoActualKind === "coach"
              ? addMonthsToPeriod(sourcePeriod, 1)
              : sourcePeriod;

          if (!targetPeriods.has(paymentPeriod)) {
            return [];
          }

          const amount =
            findActualAmountForCost(cost, costs, actuals, sourcePeriod) ??
            cost.amount * actualUnits;

          if (amount <= 0) {
            return [];
          }

          const concept = autoActualKind === "coach" ? "Horas DT reales" : "Cancha real";
          const unitLabel = autoActualKind === "coach" ? "horas" : "canchas";
          const paymentRule =
            autoActualKind === "coach"
              ? "Pago a mes vencido."
              : "Pago en el mes del partido.";

          return {
            id: `fee-calculator-operating-${autoActualKind}-${cost.id}-${sourcePeriod}`,
            date: `${paymentPeriod}-01`,
            period: paymentPeriod,
            type: "expense",
            concept,
            amount,
            repeatsMonthly: false,
            startPeriod: paymentPeriod,
            endPeriod: paymentPeriod,
            notes: `${paymentRule} ${formatPeriodLabel(sourcePeriod)}: ${formatInteger(actualUnits)} ${unitLabel}. Monto real: ${formatCurrency(amount)}.`,
            active: true,
            source: "fee-calculator",
            scenario: "real",
          } satisfies CashFlowTransactionRecord;
        }),
    )
    .sort((left, right) => {
      const dateComparison = (left.date ?? "").localeCompare(right.date ?? "");

      return dateComparison || left.concept.localeCompare(right.concept, "es");
    });
}

function getCashFlowProjectionPeriods(period: string) {
  return Array.from(new Set([...getLastPeriods(12), period])).sort();
}

function getCashFlowChartPeriods(period: string) {
  return Array.from(
    new Set([...getCashFlowProjectionPeriods(period), ...getYearPeriods(period)]),
  ).sort();
}

export function getCashFlowLedgerPeriods(period: string) {
  const chartPeriods = getCashFlowChartPeriods(period);
  const firstChartPeriod = chartPeriods[0] ?? period;
  const historyEndPeriod = getPreviousPeriod(firstChartPeriod);
  const historyStartPeriod = addMonthsToPeriod(firstChartPeriod, -12);
  const historyPeriods =
    historyStartPeriod <= historyEndPeriod
      ? getPeriodsBetween(historyStartPeriod, historyEndPeriod)
      : [];

  return Array.from(new Set([...historyPeriods, ...chartPeriods])).sort();
}

function getYearPeriods(period: string) {
  const [year] = period.split("-");

  return Array.from({ length: 12 }, (_, index) => {
    return `${year}-${String(index + 1).padStart(2, "0")}`;
  });
}

function getPeriodsBetween(startPeriod: string, endPeriod: string) {
  const periods: string[] = [];
  let current = startPeriod;

  while (current <= endPeriod && periods.length < 120) {
    periods.push(current);
    current = addMonthsToPeriod(current, 1);
  }

  return periods;
}

export function addMonthsToPeriod(period: string, monthsToAdd: number) {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(year, month - 1 + monthsToAdd, 1);

  return getCurrentPeriod(date);
}

function getCashFlowDateForPeriod(date: string | undefined, period: string) {
  if (!date) {
    return `${period}-01`;
  }

  const day = Number(date.slice(8, 10)) || 1;
  const [year, month] = period.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();

  return `${period}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
}

function sumCashFlow(
  transactions: CashFlowTransactionRecord[],
  type: CashFlowTransactionType,
) {
  return transactions
    .filter((transaction) => transaction.type === type)
    .reduce((total, transaction) => total + transaction.amount, 0);
}

function isPlayerPaidExpenseTransaction(transaction: Pick<CashFlowTransaction, "id">) {
  return transaction.id.startsWith("player-expense-");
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

export function playerMatchesLookup(player: PlayerRecord, lookupKeys: Set<string>) {
  return lookupSetsIntersect(
    buildPlayerLookupKeys(player.id, player.name, player.email, player.phone),
    lookupKeys,
  );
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

function rowsToRecords(rows: unknown[][]): SheetRecord[] {
  if (rows.length === 0) {
    return [];
  }

  const [headerRow = [], ...dataRows] = rows;
  const headers = headerRow.map((header) => normalizeHeader(String(header)));

  return dataRows
    .filter((row) => row.some((cell) => String(cell ?? "").trim().length > 0))
    .map((row) =>
      headers.reduce<SheetRecord>((record, header, index) => {
        if (header) {
          record[header] = String(row[index] ?? "").trim();
        }

        return record;
      }, {}),
    );
}

function normalizeHeader(header: string) {
  return header
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function pick(record: SheetRecord, keys: string[]) {
  for (const key of keys) {
    if (record[key]) {
      return record[key];
    }
  }

  return "";
}

function pickNumber(record: SheetRecord, keys: string[]) {
  const value = pick(record, keys);

  if (!value) {
    return undefined;
  }

  const parsed = Number(value.replace(",", "."));

  return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function normalizeClubPlayerName(value: string) {
  return normalizeText(value).replace(/\s+/g, " ");
}

export function createClubPlayerId(name: string) {
  const normalized = normalizeClubPlayerName(name);

  if (!normalized) {
    return "";
  }

  return normalizeHeader(normalized).replace(/_/g, "-");
}

export function buildPlayerLookupKeys(...values: Array<string | undefined | null>) {
  const keys = new Set<string>();

  for (const value of values) {
    addPlayerLookupKeys(keys, value);
  }

  return keys;
}

function addPlayerLookupKeys(keys: Set<string>, value?: string | null) {
  const rawValue = String(value ?? "").trim();

  if (!rawValue) {
    return;
  }

  addPlayerLookupKeyVariants(keys, rawValue);

  try {
    const decodedValue = decodeURIComponent(rawValue);

    if (decodedValue !== rawValue) {
      addPlayerLookupKeyVariants(keys, decodedValue);
    }
  } catch {
    // The value can already be a plain ID instead of a URL-encoded segment.
  }
}

function addPlayerLookupKeyVariants(keys: Set<string>, value: string) {
  const trimmedValue = value.trim();
  const normalizedName = normalizeClubPlayerName(trimmedValue);
  const headerKey = normalizeHeader(trimmedValue);

  for (const key of [
    trimmedValue,
    trimmedValue.toLowerCase(),
    trimmedValue.replace(/_/g, "-"),
    trimmedValue.replace(/-/g, "_"),
    normalizedName,
    normalizeHeader(normalizedName),
    createClubPlayerId(normalizedName),
    headerKey,
    headerKey.replace(/_/g, "-"),
  ]) {
    if (key) {
      keys.add(key);
    }
  }
}

export function lookupSetsIntersect(first: Set<string>, second: Set<string>) {
  for (const key of first) {
    if (second.has(key)) {
      return true;
    }
  }

  return false;
}

function createUniqueClubPlayerId(baseId: string, seenIds: Set<string>) {
  let id = baseId;
  let suffix = 2;

  while (seenIds.has(id)) {
    id = `${baseId}-${suffix}`;
    suffix += 1;
  }

  seenIds.add(id);
  return id;
}

function normalizeClubPhone(value: string) {
  const digits = value.replace(/\D/g, "");

  if (!digits) {
    return "-";
  }

  if (digits.startsWith("549") || digits.startsWith("54")) {
    return digits;
  }

  const withoutLeadingZero = digits.replace(/^0+/, "");

  if (withoutLeadingZero.startsWith("11") && withoutLeadingZero.length === 10) {
    return `549${withoutLeadingZero}`;
  }

  if (withoutLeadingZero.length === 8) {
    return `54911${withoutLeadingZero}`;
  }

  return withoutLeadingZero;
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

export function uniquePlayerNames(players: string[]) {
  const seen = new Set<string>();

  return players.filter((player) => {
    const key = normalizeClubPlayerName(player);

    if (!key || seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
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

function calculateAppBaseQuotaForPeriod(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
) {
  const previousPeriod = getPreviousPeriod(period);
  const plannedQuota = calculateBaseQuotaForPeriod(costs, actuals, period, "forecast");
  const previousPlannedQuota = calculateBaseQuotaForPeriod(
    costs,
    actuals,
    previousPeriod,
    "forecast",
  );
  const previousActualQuota = calculateBaseQuotaForPeriod(
    costs,
    actuals,
    previousPeriod,
    "actual",
  );

  return Math.max(plannedQuota + previousActualQuota - previousPlannedQuota, 0);
}

function calculatePlayerAppBaseQuotaForPeriod(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  player: PlayerRecord,
) {
  const previousPeriod = getPreviousPeriod(period);
  const plannedQuota = calculatePlayerBaseQuotaForPeriod(
    costs,
    actuals,
    period,
    "forecast",
    player,
  );
  const previousPlannedQuota = calculatePlayerBaseQuotaForPeriod(
    costs,
    actuals,
    previousPeriod,
    "forecast",
    player,
  );
  const previousActualQuota = calculatePlayerBaseQuotaForPeriod(
    costs,
    actuals,
    previousPeriod,
    "actual",
    player,
  );

  return Math.max(plannedQuota + previousActualQuota - previousPlannedQuota, 0);
}

function buildFeeCalculatorAdjustments(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
): FeeCalculatorAdjustment[] {
  return costs
    .filter((cost) => isCostActiveForPeriod(cost, period))
    .map((cost) => {
      const actualUnits = findActualUnitsForCost(cost, costs, actuals, period);

      if (typeof actualUnits !== "number") {
        return null;
      }

      const splitBetween = getCostSplitBetween(cost);
      const forecastUnits = cost.forecastUnits;
      const unitDifference = actualUnits - forecastUnits;
      const forecastAmount = cost.amount * forecastUnits;
      const actualAmount =
        findActualAmountForCost(cost, costs, actuals, period) ??
        cost.amount * actualUnits;
      const forecastShare = forecastAmount / splitBetween;
      const actualShare = actualAmount / splitBetween;
      const variance = actualShare - forecastShare;

      if (Math.abs(variance) < 0.01) {
        return null;
      }

      return {
        id: `adjustment-${cost.id}-${period}`,
        name: getAdjustmentName(cost),
        sourceCostId: cost.id,
        sourceCostName: cost.name,
        type: cost.type,
        period,
        forecastUnits,
        actualUnits,
        unitDifference,
        unitAmount: cost.amount,
        forecastAmount,
        actualAmount,
        splitBetween,
        forecastShare,
        actualShare,
        variance,
      } satisfies FeeCalculatorAdjustment;
    })
    .filter((adjustment): adjustment is FeeCalculatorAdjustment => Boolean(adjustment))
    .sort((left, right) => left.name.localeCompare(right.name, "es"));
}

function getFeeCalculatorQuotaDefinition({
  activeCosts,
  actuals,
  currentPeriod,
  effectiveActuals,
  previousPeriod,
  previousPeriodMatches,
}: {
  activeCosts: FeeCalculatorCost[];
  actuals: FeeCalculatorActual[];
  currentPeriod: string;
  effectiveActuals: FeeCalculatorActual[];
  previousPeriod: string;
  previousPeriodMatches: MatchRecord[];
}): { status: "defined" | "undefined"; reasons: string[] } {
  const reasons: string[] = [];
  const currentCosts = activeCosts.filter((cost) =>
    isCostActiveForPeriod(cost, currentPeriod),
  );

  if (currentCosts.length === 0) {
    reasons.push("Faltan gastos definidos para este mes.");
  }

  const previousCosts = activeCosts.filter((cost) =>
    isCostActiveForPeriod(cost, previousPeriod),
  );

  if (previousCosts.length === 0) {
    return {
      status: reasons.length > 0 ? "undefined" : "defined",
      reasons,
    };
  }

  const requiredActualKinds = [
    { kind: "court" as const, label: "cancha" },
    { kind: "coach" as const, label: "DT" },
  ];

  for (const required of requiredActualKinds) {
    const cost = previousCosts.find(
      (candidate) => getAutoActualCostKind(candidate) === required.kind,
    );

    if (!cost) {
      reasons.push(`Falta el costo de ${required.label} del mes anterior.`);
      continue;
    }

    const explicitActual = findActualForCost(cost, activeCosts, actuals, previousPeriod);
    const effectiveActual = findActualForCost(
      cost,
      activeCosts,
      effectiveActuals,
      previousPeriod,
    );
    const canUseInferredActual = previousPeriodMatches.length > 0 && effectiveActual;

    if (!explicitActual && !canUseInferredActual) {
      reasons.push(`Falta cargar el ajuste real de ${required.label}.`);
    }
  }

  return {
    status: reasons.length > 0 ? "undefined" : "defined",
    reasons,
  };
}

function calculateBaseQuotaForPeriod(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  mode: "forecast" | "actual",
) {
  return costs
    .filter((cost) => cost.type !== "custom" && isCostActiveForPeriod(cost, period))
    .reduce(
      (total, cost) => total + calculateCostShare(cost, costs, actuals, period, mode),
      0,
    );
}

function calculateCostShare(
  cost: FeeCalculatorCost,
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  mode: "forecast" | "actual",
) {
  const actualUnits = findActualUnitsForCost(cost, costs, actuals, period);
  const units =
    mode === "actual" && typeof actualUnits === "number"
      ? actualUnits
      : cost.forecastUnits;
  const total =
    mode === "actual" && typeof actualUnits === "number"
      ? (findActualAmountForCost(cost, costs, actuals, period) ?? cost.amount * units)
      : cost.amount * units;

  return total / getCostSplitBetween(cost);
}

function calculatePlayerCostVarianceForPeriod(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  player: PlayerRecord,
  kind: "base" | "additional" = "base",
) {
  return costs
    .filter(
      (cost) =>
        (kind === "additional" ? cost.type === "custom" : cost.type !== "custom") &&
        isCostActiveForPeriod(cost, period),
    )
    .reduce((total, cost) => {
      const actualUnits = findActualUnitsForCost(cost, costs, actuals, period);

      if (typeof actualUnits !== "number") {
        return total;
      }

      const actualShare = calculatePlayerCostShare(
        cost,
        costs,
        actuals,
        period,
        "actual",
        player,
      );
      const forecastShare = calculatePlayerCostShare(
        cost,
        costs,
        actuals,
        period,
        "forecast",
        player,
      );

      return total + actualShare - forecastShare;
    }, 0);
}

function calculatePlayerAdditionalQuotaForPeriod(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  player: PlayerRecord,
  skipPreviousPeriodEffects = false,
) {
  const planned = costs
    .filter((cost) => cost.type === "custom" && isCostActiveForPeriod(cost, period))
    .reduce(
      (total, cost) =>
        total +
        calculatePlayerCostShare(cost, costs, actuals, period, "forecast", player),
      0,
    );
  const variance = skipPreviousPeriodEffects
    ? 0
    : calculatePlayerCostVarianceForPeriod(
        costs,
        actuals,
        getPreviousPeriod(period),
        player,
        "additional",
      );
  return planned + variance;
}

function calculatePlayerBaseQuotaForPeriod(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  mode: "forecast" | "actual",
  player: PlayerRecord,
) {
  return costs
    .filter((cost) => cost.type !== "custom" && isCostActiveForPeriod(cost, period))
    .reduce(
      (total, cost) =>
        total + calculatePlayerCostShare(cost, costs, actuals, period, mode, player),
      0,
    );
}

export function calculatePlayerCostShare(
  cost: FeeCalculatorCost,
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  mode: "forecast" | "actual",
  player: PlayerRecord,
) {
  if (!isCostAssignedToPlayer(cost, player)) {
    return 0;
  }

  const actualUnits = findActualUnitsForCost(cost, costs, actuals, period);
  const units =
    mode === "actual" && typeof actualUnits === "number"
      ? actualUnits
      : cost.forecastUnits;
  const total =
    mode === "actual" && typeof actualUnits === "number"
      ? (findActualAmountForCost(cost, costs, actuals, period) ?? cost.amount * units)
      : cost.amount * units;

  return total / getCostSplitBetween(cost);
}

function getCostSplitBetween(cost: FeeCalculatorCost) {
  return Math.max(cost.splitBetween, 1);
}

function isCostAssignedToPlayer(cost: FeeCalculatorCost, player: PlayerRecord) {
  if (cost.assignedPlayerIds.length === 0) {
    return true;
  }

  const lookupKeys = buildPlayerLookupKeys(
    player.id,
    player.name,
    player.email,
    player.phone,
  );

  return cost.assignedPlayerIds.some((assignedPlayerId) =>
    lookupSetsIntersect(lookupKeys, buildPlayerLookupKeys(assignedPlayerId)),
  );
}

function getActivePlayersForPeriod(
  players: PlayerRecord[],
  playerStatuses: FeeCalculatorPlayerStatusRecord[],
  period: string,
) {
  const playerStatusMap = buildFeeCalculatorPlayerStatusMap(playerStatuses, period);

  return players.filter(
    (player) =>
      mapPlayerToFeeCalculatorPlayer(player, playerStatusMap).status === "active",
  );
}

function wasPlayerInactiveForPeriod(
  player: PlayerRecord,
  playerStatuses: FeeCalculatorPlayerStatusRecord[],
  period: string,
) {
  const playerStatusMap = buildFeeCalculatorPlayerStatusMap(playerStatuses, period);

  return mapPlayerToFeeCalculatorPlayer(player, playerStatusMap).status === "inactive";
}

export function mergeInferredFeeCalculatorActuals(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  matches: MatchRecord[],
  period: string,
  requireActiveInPeriod = true,
) {
  const merged = [...actuals];

  costs.forEach((cost) => {
    if (requireActiveInPeriod && !isCostActiveForPeriod(cost, period)) {
      return;
    }

    const existingIndex = merged.findIndex(
      (actual) => actual.costId === cost.id && actual.period === period,
    );
    const existingActual = existingIndex >= 0 ? merged[existingIndex] : undefined;

    const inferredUnits = inferActualUnitsForCost(cost, matches, period);

    if (typeof inferredUnits !== "number") {
      return;
    }

    if (existingActual && !isInferredFeeCalculatorActual(existingActual)) {
      return;
    }

    const autoActualKind = getAutoActualCostKind(cost);
    const inferredActual = {
      id: `auto-${cost.id}-${period}`,
      costId: cost.id,
      period,
      actualUnits: inferredUnits,
      actualAmount: cost.amount * inferredUnits,
      notes:
        autoActualKind === "coach"
          ? "Autocalculado desde Asistió joaco? x 3 horas."
          : "Autocalculado desde partidos Local.",
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      merged[existingIndex] = inferredActual;
    } else {
      merged.push(inferredActual);
    }
  });

  return merged;
}

function isInferredFeeCalculatorActual(actual: FeeCalculatorActual) {
  const normalizedNotes = normalizeText(actual.notes);

  return (
    actual.id.startsWith("auto-") ||
    normalizedNotes.includes("autocalculado") ||
    normalizedNotes.includes("partidos local") ||
    normalizedNotes.includes("asistio joaco")
  );
}

function findActualUnitsForCost(
  cost: FeeCalculatorCost,
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
) {
  return findActualForCost(cost, costs, actuals, period)?.actualUnits;
}

function findActualAmountForCost(
  cost: FeeCalculatorCost,
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
) {
  const actual = findActualForCost(cost, costs, actuals, period);

  if (!actual) {
    return undefined;
  }

  if (typeof actual.actualAmount === "number" && Number.isFinite(actual.actualAmount)) {
    return Math.max(actual.actualAmount, 0);
  }

  return cost.amount * actual.actualUnits;
}

function findActualForCost(
  cost: FeeCalculatorCost,
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
) {
  const exactActual = actuals.find(
    (actual) => actual.costId === cost.id && actual.period === period,
  );

  if (exactActual) {
    return exactActual;
  }

  if (!getAutoActualCostKind(cost)) {
    return undefined;
  }

  return actuals.find((actual) => {
    if (actual.period !== period || actual.costId === cost.id) {
      return false;
    }

    const actualCost = costs.find((candidate) => candidate.id === actual.costId);

    return isCompatibleAutoActualCost(cost, actualCost);
  });
}

function isCompatibleAutoActualCost(
  cost: FeeCalculatorCost,
  actualCost: FeeCalculatorCost | undefined,
) {
  if (!actualCost) {
    return false;
  }

  return (
    getAutoActualCostKind(actualCost) === getAutoActualCostKind(cost) &&
    normalizeText(actualCost.name) === normalizeText(cost.name)
  );
}

function inferActualUnitsForCost(
  cost: FeeCalculatorCost,
  matches: MatchRecord[],
  period: string,
) {
  const periodMatches = matches.filter((match) => match.period === period);

  const autoActualKind = getAutoActualCostKind(cost);

  if (autoActualKind === "court") {
    return periodMatches.filter(isLocalMatch).length;
  }

  if (autoActualKind === "coach") {
    return periodMatches.filter((match) => match.coachAttended).length * 3;
  }

  return undefined;
}

function getAutoActualCostKind(cost: FeeCalculatorCost): "court" | "coach" | undefined {
  if (cost.type === "court" || cost.type === "coach") {
    return cost.type;
  }

  const normalizedName = normalizeText(cost.name);
  const normalizedKey = normalizeHeader(cost.name);

  if (/\bcancha(s)?\b/.test(normalizedName) || normalizedKey.includes("cancha")) {
    return "court";
  }

  if (
    normalizedName.includes("director tecnico") ||
    normalizedName.includes("joaco") ||
    /\b(dt|tecnico|entrenador)\b/.test(normalizedName) ||
    /(^|_)(dt|tecnico|entrenador)(_|$)/.test(normalizedKey)
  ) {
    return "coach";
  }

  return undefined;
}

function getAdjustmentName(cost: FeeCalculatorCost) {
  const autoActualKind = getAutoActualCostKind(cost);

  if (autoActualKind === "court") {
    return "Ajuste cancha real";
  }

  if (autoActualKind === "coach") {
    return "Ajuste horas DT";
  }

  return `Ajuste ${cost.name}`;
}

function isLocalMatch(match: MatchRecord) {
  return normalizeText(match.venue) === "local";
}

export function isCostActiveForPeriod(cost: FeeCalculatorCost, period: string) {
  if (!cost.active) {
    return false;
  }

  return period === cost.startPeriod;
}

export function getPreviousPeriod(period: string) {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(year, month - 2, 1);

  return getCurrentPeriod(date);
}

function buildPeriodRange(startPeriod: string, endPeriod: string) {
  const [startYear, startMonth] = startPeriod.split("-").map(Number);
  const [endYear, endMonth] = endPeriod.split("-").map(Number);
  const cursor = new Date(startYear, startMonth - 1, 1);
  const end = new Date(endYear, endMonth - 1, 1);
  const periods: string[] = [];

  while (cursor <= end && periods.length < 240) {
    periods.push(getCurrentPeriod(cursor));
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return periods.length > 0 ? periods : [endPeriod];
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

function normalizePlayerDirectoryStatus(
  value: string,
  leftAt?: string,
): PlayerDirectoryStatus {
  const status = normalizeText(value);

  if (
    leftAt ||
    ["baja", "dado de baja", "dado_de_baja", "inactivo", "inactive", "deleted"].includes(
      status,
    )
  ) {
    return "inactive";
  }

  return "active";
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

function parseMoney(value: string) {
  if (!value) {
    return 0;
  }

  const raw = String(value)
    .replace(/\s/g, "")
    .replace(/[^\d,.-]/g, "");

  if (!raw) {
    return 0;
  }

  const sign = raw.includes("-") ? -1 : 1;
  const unsigned = raw.replace(/-/g, "");
  const commaIndex = unsigned.lastIndexOf(",");
  const dotIndex = unsigned.lastIndexOf(".");
  const normalized =
    commaIndex >= 0 && dotIndex >= 0
      ? normalizeMixedMoneySeparators(unsigned, commaIndex > dotIndex ? "," : ".")
      : normalizeSingleMoneySeparator(unsigned);
  const parsed = Number(normalized);

  return Number.isFinite(parsed) ? parsed * sign : 0;
}

function normalizeMixedMoneySeparators(value: string, decimalSeparator: "," | ".") {
  const thousandsSeparator = decimalSeparator === "," ? "." : ",";

  return value
    .replace(new RegExp(`\\${thousandsSeparator}`, "g"), "")
    .replace(decimalSeparator, ".");
}

function normalizeSingleMoneySeparator(value: string) {
  const separator = value.includes(",") ? "," : value.includes(".") ? "." : "";

  if (!separator) {
    return value;
  }

  const parts = value.split(separator);
  const lastPart = parts.at(-1) ?? "";

  if (parts.length > 2) {
    const hasDecimalPart = lastPart.length > 0 && lastPart.length !== 3;

    if (!hasDecimalPart) {
      return parts.join("");
    }

    return `${parts.slice(0, -1).join("")}.${lastPart}`;
  }

  const [integerPart = "", decimalPart = ""] = parts;
  const isThousandsSeparator =
    decimalPart.length === 3 && integerPart.length > 0 && integerPart !== "0";

  if (isThousandsSeparator) {
    return `${integerPart}${decimalPart}`;
  }

  return `${integerPart}.${decimalPart}`;
}

function parseNumericValue(value: string) {
  const parsed = Number(String(value || "").replace(",", "."));

  return Number.isFinite(parsed) ? parsed : 0;
}

function parseDate(value: string) {
  if (!value) {
    return undefined;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const [day, month, year] = value.split(/[/-]/);

  if (day && month && year) {
    return `${year.padStart(4, "20")}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString().slice(0, 10);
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

export function getCurrentPeriod(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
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

function getLastPeriods(count: number) {
  const now = new Date();

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1);
    return getCurrentPeriod(date);
  });
}

function getLastYears(count: number) {
  const currentYear = new Date().getFullYear();

  return Array.from({ length: count }, (_, index) => currentYear - (count - 1 - index));
}

function formatPeriodLabel(period: string) {
  const [year, month] = period.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);

  if (Number.isNaN(date.getTime())) {
    return period;
  }

  return new Intl.DateTimeFormat("es-AR", {
    month: "short",
  }).format(date);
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

function formatInteger(value: number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 0,
  }).format(value);
}

function formatPercent(value: number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 1,
    style: "percent",
  }).format(value);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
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

function parseDateTime(value: string) {
  if (!value) {
    return undefined;
  }

  const parsed = new Date(value);

  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }

  const parsedDate = parseDate(value);

  return parsedDate ? `${parsedDate}T00:00:00.000Z` : undefined;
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

function getArgentinaTodayIsoDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
  }).formatToParts(new Date());
  const values = new Map(parts.map((part) => [part.type, part.value]));

  return `${values.get("year")}-${values.get("month")}-${values.get("day")}`;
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

export const matchStorageHeaders = [
  "id",
  "fecha",
  "rival",
  "competencia",
  "jugadores",
  "sede",
  "dt",
  "marca_temporal",
];

export function buildMatchStorageRow(match: AttendanceMatch) {
  return [
    match.id,
    match.date,
    match.rival,
    match.sourceType ?? "",
    match.players.join("\n"),
    match.venue,
    match.coachAttended ? "si" : "no",
    match.loadedAt,
  ];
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
