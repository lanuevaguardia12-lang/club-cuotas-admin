import {
  AlertTriangle,
  BarChart3,
  CircleDollarSign,
  Percent,
  TrendingUp,
  UserMinus,
  UserPlus,
  UsersRound,
} from "lucide-react";
import type { DashboardData } from "@/types/dashboard";
import { SportsPanel } from "@/components/sports/panel";
import { formatPeriod } from "@/lib/player-profile";

const metricIcons = {
  "total-players": UsersRound,
  "delinquency-rate": Percent,
  "monthly-income": CircleDollarSign,
  "annual-income": TrendingUp,
  "new-players": UserPlus,
  "dropped-players": UserMinus,
  debtors: AlertTriangle,
};

const metricTones = {
  neutral: "bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  warning: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  danger: "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
};

export function MonthMetrics({ dashboard }: { dashboard: DashboardData }) {
  return (
    <SportsPanel title="Indicadores del club" subtitle={formatPeriod(dashboard.period)}>
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {dashboard.metrics.map((item) => {
          const Icon = metricIcons[item.id as keyof typeof metricIcons] ?? BarChart3;
          return (
            <div
              key={item.id}
              className="bg-background grid min-w-0 gap-1 rounded-2xl p-4"
            >
              <dt className="flex items-center justify-between gap-2 text-xs font-semibold tracking-wide uppercase">
                {item.title}
                <span className={`rounded-full p-2 ${metricTones[item.tone]}`}>
                  <Icon className="size-4" aria-hidden />
                </span>
              </dt>
              <dd className="font-[family-name:var(--club-display)] text-3xl">
                {item.value}
              </dd>
              <dd className="text-muted-foreground text-xs">{item.detail}</dd>
            </div>
          );
        })}
      </dl>
    </SportsPanel>
  );
}
