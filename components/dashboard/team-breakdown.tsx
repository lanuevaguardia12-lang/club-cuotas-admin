import type { buildTeamStats } from "@/lib/team-stats";
import styles from "./team-stats.module.css";

export function TeamBreakdown({ stats }: { stats: ReturnType<typeof buildTeamStats> }) {
  const diff = stats.goalDifference;
  return (
    <div className={styles.breakdown}>
      <dl className={styles.goals}>
        <div>
          <dt>Goles a favor</dt>
          <dd>{stats.goalsFor}</dd>
        </div>
        <div>
          <dt>Goles en contra</dt>
          <dd>{stats.goalsAgainst}</dd>
        </div>
        <div>
          <dt>Diferencia</dt>
          <dd>{diff > 0 ? "+" + diff : diff}</dd>
        </div>
      </dl>
      <dl className={styles.details}>
        <div>
          <dt>Efectividad</dt>
          <dd>{stats.effectiveness}%</dd>
        </div>
        <div>
          <dt>Vallas invictas</dt>
          <dd>
            {stats.cleanSheets} <span>({stats.cleanSheetRate}%)</span>
          </dd>
        </div>
        <div>
          <dt>Victorias de local</dt>
          <dd>{stats.homeWins}</dd>
        </div>
        <div>
          <dt>Victorias de visitante</dt>
          <dd>{stats.awayWins}</dd>
        </div>
      </dl>
    </div>
  );
}
