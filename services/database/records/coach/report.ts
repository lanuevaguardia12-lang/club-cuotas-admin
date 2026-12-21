import "server-only";
import type { FeeCalculatorCost, FeeCalculatorActual } from "@/types/fee-calculator";
import type { MatchRecord } from "@/types/match-attendance";
import type { CoachRecordsData, CoachRecordMatch } from "@/types/coach-records";
import { addMonthsToPeriod } from "@/lib/cash-flow/periods";
import { mergeInferredFeeCalculatorActuals } from "@/services/database/fee-calculator/infer-actuals";
import {
  findActualUnitsForCost,
  findActualAmountForCost,
} from "@/services/database/fee-calculator/actual-lookup";
import { formatPeriodLabel } from "@/lib/cash-flow/format";
import { buildCoachRecordsEmailBody } from "@/services/database/records/coach/email";
import {
  COACH_RECORDS_EMAIL_CC,
  COACH_RECORDS_EMAIL_TO,
} from "@/services/database/records/coach/recipients";
import { getAutoActualCostKind } from "@/lib/fee-calculator/actual-kind";
import { isCostActiveForPeriod } from "@/services/database/fee-calculator/cost-share";
import type { LeagueCompetitionKind } from "@/types/fixture";
import { normalizeText } from "@/services/database/record-fields";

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
