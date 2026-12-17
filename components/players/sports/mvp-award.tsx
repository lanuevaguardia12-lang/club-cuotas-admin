import styles from "./sports.module.css";

export function MvpAward({ wins }: { wins?: number }) {
  return (
    <div role="img" className={styles.award} aria-label={`MVP ganados: ${wins ?? "—"}`}>
      <svg viewBox="0 0 90 68" fill="currentColor" aria-hidden="true">
        <path d="m45 0 2.2 4.5 5 .7-3.6 3.5.8 5-4.4-2.4-4.4 2.4.8-5-3.6-3.5 5-.7z" />
        {[false, true].map((mirror) => (
          <g
            key={String(mirror)}
            transform={mirror ? "translate(90 0) scale(-1 1)" : undefined}
          >
            <path d="M28 60Q6 54 12 25" stroke="currentColor" fill="none" />
            {[0, 1, 2, 3, 4].map((leaf) => (
              <path
                key={leaf}
                transform={`rotate(${-leaf * 13} 44 30)`}
                d="M12 29Q9 22 16 16Q16 24 12 29ZM12 35Q5 32 4 24Q10 26 12 35ZM13 36Q12 30 19 26Q18 33 13 36Z"
              />
            ))}
          </g>
        ))}
      </svg>
      <strong>{wins ?? "—"}</strong>
      MVP
    </div>
  );
}
