import type {
  FundraisingSource,
  FundraisingBenefitApplication,
} from "@/types/fundraising";
import type { DataSourceState } from "@/types/dashboard";
import type { PlayerDirectoryStatus } from "@/types/players";

export type FeeCalculatorCostType = "fixed" | "court" | "coach" | "custom";

export interface FeeCalculatorCost {
  id: string;
  name: string;
  type: FeeCalculatorCostType;
  startPeriod: string;
  endPeriod: string;
  amount: number;
  repeatsMonthly: boolean;
  splitBetween: number;
  assignedPlayerIds: string[];
  forecastUnits: number;
  notes: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FeeCalculatorActual {
  id: string;
  costId: string;
  period: string;
  actualUnits: number;
  actualAmount?: number;
  notes: string;
  updatedAt: string;
}

export interface FeeRefundPolicyRule {
  fromPercent: number;
  toPercent: number;
  refundPercent: number;
}

export interface FeeMatchDetail {
  date: string;
  rival: string;
}

export interface FeePlayerMatchSummary {
  playerId: string;
  playerName: string;
  period: string;
  playedMatches: number;
  totalMatches: number;
  attendanceRate: number;
  matches: FeeMatchDetail[];
  absentMatches: FeeMatchDetail[];
}

export interface FeeCalculatorAdjustment {
  id: string;
  name: string;
  sourceCostId: string;
  sourceCostName: string;
  type: FeeCalculatorCostType;
  period: string;
  forecastUnits: number;
  actualUnits: number;
  unitDifference: number;
  unitAmount: number;
  forecastAmount: number;
  actualAmount: number;
  splitBetween: number;
  forecastShare: number;
  actualShare: number;
  variance: number;
}

export interface FeeCalculatorPlayer {
  id: string;
  name: string;
  category: string;
  status: PlayerDirectoryStatus;
}

export interface FeePlayerCalculation {
  additionalQuota: number;
  benefitDiscount: number;
  playerId: string;
  playerName: string;
  currentPeriod: string;
  previousPeriod: string;
  baseQuota: number;
  plannedCurrentQuota: number;
  previousBaseQuota: number;
  previousQuotaWithAdjustmentsAndRefunds: number;
  previousCostVariance: number;
  refundPercent: number;
  refundAmount: number;
  quotaWithAdjustmentsAndRefunds: number;
  expenseCredit: number;
  finalQuota: number;
  attendanceRate: number;
  playedMatches: number;
  totalMatches: number;
  matches: FeeMatchDetail[];
}

export interface FeeCalculatorSummary {
  additionalQuota: number;
  period: string;
  previousPeriod: string;
  quotaStatus: "defined" | "undefined";
  quotaStatusReasons: string[];
  plannedCurrentQuota: number;
  previousBaseQuota: number;
  previousCostVariance: number;
  baseQuota: number;
  activeCosts: number;
  players: number;
  totalMatchesPreviousPeriod: number;
  totalLocalMatchesPreviousPeriod: number;
  coachHoursPreviousPeriod: number;
}

export interface FeeCalculatorData {
  benefitCostShares?: Record<string, Record<string, number>>;
  fundraisingSources?: FundraisingSource[];
  benefitApplications?: FundraisingBenefitApplication[];
  benefitEvents?: FundraisingBenefitApplication[];
  period: string;
  previousPeriod: string;
  costs: FeeCalculatorCost[];
  actuals: FeeCalculatorActual[];
  adjustments: FeeCalculatorAdjustment[];
  players: FeeCalculatorPlayer[];
  refundPolicy: FeeRefundPolicyRule[];
  playerCalculations: FeePlayerCalculation[];
  matchSummaries: FeePlayerMatchSummary[];
  summary: FeeCalculatorSummary;
  emptyState: {
    title: string;
    description: string;
  };
  source: DataSourceState;
}

export interface UpsertFeeCalculatorCostInput {
  id?: string;
  name: string;
  type: FeeCalculatorCostType;
  startPeriod: string;
  endPeriod: string;
  amount: number;
  repeatsMonthly: boolean;
  splitBetween: number;
  assignedPlayerIds?: string[];
  forecastUnits: number;
  notes?: string;
}

export interface UpdateFeeCalculatorActualInput {
  costId: string;
  period: string;
  actualUnits: number;
  actualAmount?: number;
  notes?: string;
}

export interface UpdateFeeCalculatorPlayerStatusInput {
  playerId: string;
  playerName: string;
  period: string;
  status: PlayerDirectoryStatus;
  notes?: string;
}

export interface UpdateFeeRefundPolicyInput {
  rules: FeeRefundPolicyRule[];
}

export interface PlayerExpenseCredit {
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
