import type { buildTeamStats } from "@/lib/team-stats";
import styles from "./team-stats.module.css";

/** La proporción de cada arco representa partidos, independientemente del puntaje. */
export function TeamResults({ stats }: { stats: ReturnType<typeof buildTeamStats> }) {
  const { played, wins, draws, losses } = stats;
  if (!played) return null;
  const results = [
    { label: "Victorias", count: wins, color: "var(--club-gold)" },
    { label: "Empates", count: draws, color: "var(--club-ice)" },
    { label: "Derrotas", count: losses, color: "#fb958e" },
  ];
  const winEnd = (100 * wins) / played;
  const drawEnd = (100 * (wins + draws)) / played;
  return (
    <div className={styles.results} aria-live="polite">
      <div className={styles.chart}>
        <div
          aria-hidden
          className={styles.ring}
          style={{
            background: `conic-gradient(${results[0].color} ${winEnd}%, ${results[1].color} ${winEnd}% ${drawEnd}%, ${results[2].color} ${drawEnd}%)`,
          }}
        />
        <strong>{played}</strong>
        <span>{played === 1 ? "Partido" : "Partidos"}</span>
      </div>
      <dl className={styles.legend}>
        {results.map(({ label, count, color }) => (
          <div key={label}>
            <dt>
              <span style={{ backgroundColor: color }} />
              {label}
            </dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
