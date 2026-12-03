import type { CSSProperties } from "react";

import styles from "./goal-loading-animation.module.css";

const confettiItems = [
  { id: 1, x: "-14px", y: "-18px", rot: "28deg", color: "#1d4ed8", delay: "0ms" },
  { id: 2, x: "-6px", y: "-24px", rot: "-35deg", color: "#0284c7", delay: "20ms" },
  { id: 3, x: "4px", y: "-26px", rot: "42deg", color: "#f59e0b", delay: "10ms" },
  { id: 4, x: "14px", y: "-20px", rot: "-24deg", color: "#10b981", delay: "30ms" },
  { id: 5, x: "20px", y: "-14px", rot: "55deg", color: "#ef4444", delay: "15ms" },
  { id: 6, x: "-18px", y: "-10px", rot: "-50deg", color: "#38bdf8", delay: "40ms" },
  { id: 7, x: "0px", y: "-16px", rot: "18deg", color: "#1d4ed8", delay: "25ms" },
  { id: 8, x: "10px", y: "-12px", rot: "-40deg", color: "#f59e0b", delay: "35ms" },
];

export function GoalLoadingAnimation() {
  return (
    <div className={styles.loaderWrapper} aria-hidden="true">
      <div className={styles.animStage}>
        <svg
          className={styles.goalLayer}
          width="68"
          height="58"
          viewBox="0 0 68 58"
          aria-hidden="true"
        >
          <g stroke="rgba(29, 78, 216, 0.32)" strokeWidth="1.2">
            <line x1="15" y1="2" x2="15" y2="56" />
            <line x1="28" y1="2" x2="28" y2="56" />
            <line x1="41" y1="2" x2="41" y2="56" />
            <line x1="54" y1="2" x2="54" y2="56" />
            <line x1="2" y1="14" x2="66" y2="14" />
            <line x1="2" y1="28" x2="66" y2="28" />
            <line x1="2" y1="42" x2="66" y2="42" />
          </g>
          <rect
            x="2"
            y="2"
            width="64"
            height="54"
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </svg>

        <div className={styles.characterRig}>
          <div className={styles.armLeft}>
            <span className={styles.hand} />
          </div>
          <div className={styles.armRight}>
            <span className={styles.hand} />
          </div>

          <div className={styles.legBack}>
            <span className={styles.kneeJoint} />
            <span className={styles.boot} />
          </div>
          <div className={styles.legFront}>
            <span className={styles.kneeJoint} />
            <span className={styles.boot} />
          </div>

          <div className={styles.bodyShield}>
            <span className={styles.shieldTopText}>LA NUEVA</span>
            <div className={styles.faceBox}>
              <div className={styles.eyesRow}>
                <span className={styles.eye}>
                  <span className={styles.eyebrow} />
                  <span className={styles.pupil} />
                </span>
                <span className={styles.eye}>
                  <span className={styles.eyebrow} />
                  <span className={styles.pupil} />
                </span>
              </div>
              <div className={styles.mouth} />
            </div>
            <span className={styles.shieldBottomText}>GUARDIA</span>
          </div>
        </div>

        <svg
          className={styles.ballLayer}
          width="42"
          height="38"
          viewBox="0 0 42 38"
          aria-hidden="true"
        >
          <ellipse
            cx="21"
            cy="19"
            rx="19.5"
            ry="17.5"
            fill="#ffffff"
            stroke="#0f172a"
            strokeWidth="2"
          />
          <polygon
            points="21,11.5 28.2,16.7 25.5,25.1 16.5,25.1 13.8,16.7"
            fill="#0f172a"
          />
        </svg>

        <span className={styles.impactFlash} aria-hidden="true">
          ✦
        </span>

        <div className={styles.goalCelebration}>
          <span className={styles.gooolText}>GOOOL</span>
          <div className={styles.confettiContainer}>
            {confettiItems.map((item) => (
              <span
                key={item.id}
                className={styles.confettiPiece}
                style={
                  {
                    backgroundColor: item.color,
                    animationDelay: item.delay,
                    "--tx": item.x,
                    "--ty": item.y,
                    "--rot": item.rot,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function GoalLoadingScreen({ description }: { description?: string }) {
  return (
    <main
      className="grid min-h-[55vh] place-items-center"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={description ? `Cargando: ${description}` : "Cargando"}
    >
      <div className="grid justify-items-center gap-1 text-center">
        <GoalLoadingAnimation />
        <p className="text-foreground text-base font-semibold">Cargando</p>
        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
      </div>
    </main>
  );
}
