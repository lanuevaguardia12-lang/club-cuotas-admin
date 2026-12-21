export type NotificationAuditType =
  | "all"
  | "annual-mvp"
  | "manual"
  | "birthday"
  | "fee"
  | "match-registration"
  | "mvp"
  | "upcoming-match";

export type ManualRunKind =
  | "annual-mvp"
  | "birthday"
  | "fee-defined"
  | "fee-reminder"
  | "match-registration"
  | "mvp"
  | "upcoming-match";

export interface ManualRunAction {
  body: Record<string, unknown>;
  kind: ManualRunKind;
  label: string;
  loadingLabel: string;
  path: string;
}
