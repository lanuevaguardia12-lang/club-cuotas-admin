import { Trophy } from "lucide-react";
import styles from "./sports.module.css";

interface Props {
  current?: number;
  best?: number;
}

export function AttendanceStreak({ current, best }: Props) {
  const active = current !== undefined && current > 0;
  const progress = best && current !== undefined ? Math.min(current / best, 1) : 0;
  return (
    <div className={styles.streak}>
      <div className={styles.fire} data-active={active} aria-hidden="true">
        <svg viewBox="0 0 64 76">
          <path
            fill="#ff7325"
            d="M30 1C32 18 14 24 17 39Q9 36 10 26C-7 49 7 73 31 74C56 75 71 48 54 25Q54 35 47 37C52 23 41 7 30 1Z"
          />
          <path
            fill="#ffab15"
            d="M34 19C32 33 17 38 16 51Q11 49 9 43C7 60 18 74 32 74C51 73 58 56 52 42Q49 49 43 50C45 39 42 29 34 19Z"
          />
          <path
            fill="#ffe073"
            d="M33 39C32 48 21 52 21 62C21 69 26 74 32 74C43 74 49 61 40 52Q40 58 36 59Q39 48 33 39Z"
          />
        </svg>
      </div>
      <div className={styles.streakBody}>
        <div className={styles.streakHeading}>
          <h2>Racha activa</h2>
          <span>
            <Trophy aria-hidden="true" size={14} /> Récord <b>{best ?? "—"}</b>
          </span>
        </div>
        <p>
          <strong>{current ?? "—"}</strong>{" "}
          {current === 1 ? "partido seguido" : "partidos seguidos"}
        </p>
        {best && current !== undefined ? (
          <div
            className={styles.track}
            aria-hidden="true"
            style={{ backgroundSize: best <= 20 ? `${100 / best}% 100%` : undefined }}
          >
            <div style={{ width: `${progress * 100}%` }} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
