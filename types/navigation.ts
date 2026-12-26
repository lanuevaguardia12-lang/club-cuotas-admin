import type { Permission } from "@/lib/auth/roles";

export type NavigationIcon =
  | "dashboard"
  | "account"
  | "myFee"
  | "playerOfMatch"
  | "fixture"
  | "museum"
  | "roster"
  | "feeTracking"
  | "equipmentTracking"
  | "players"
  | "teams"
  | "cashFlow"
  | "expenses"
  | "coachRecords"
  | "feeCalculator"
  | "users"
  | "reports"
  | "settings"
  | "audit"
  | "notifications"
  | "surveys"
  | "payments"
  | "api";

export interface NavigationItem {
  label: string;
  mobileLabel?: string;
  href: string;
  icon: NavigationIcon;
  permission: Permission;
}
