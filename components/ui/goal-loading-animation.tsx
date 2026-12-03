import type { CSSProperties } from "react";

import styles from "./goal-loading-animation.module.css";

const confetti = [
  [240, 67, "#ef4444"],
  [266, 45, "#f59e0b"],
  [291, 69, "#10b981"],
  [225, 91, "#38bdf8"],
  [282, 101, "#ef4444"],
  [248, 111, "#f59e0b"],
  [304, 85, "#10b981"],
  [260, 76, "#38bdf8"],
] as const;

export function GoalLoadingAnimation() {
  return (
    <div className={styles.loaderWrapper} aria-hidden="true">
      <svg className={styles.animStage} viewBox="0 0 320 220" role="presentation">
        <defs>
          <linearGradient id="goal-net" x1="0" x2="1" y1="0" y2="1">
            <stop stopColor="#eaf7ff" />
            <stop offset="1" stopColor="#c8e8fb" />
          </linearGradient>
          <clipPath id="badge-face-clip">
            <circle cx="83" cy="80" r="28" />
          </clipPath>
        </defs>

        <g className={styles.goal}>
          <path
            d="M208 122 300 118 315 132 315 203 208 203Z"
            fill="url(#goal-net)"
            stroke="#13539b"
            strokeLinejoin="round"
            strokeWidth="5"
          />
          <path
            d="m208 122 27 17v64m65-85-15 16v69m-77-45h107m-107 23h107m-78-57 17 79m16-80 11 80m16-81 5 81"
            fill="none"
            stroke="#2589c4"
            strokeWidth="1.6"
          />
          <path
            d="M208 122h92v81H208Z"
            fill="none"
            stroke="#13539b"
            strokeLinejoin="round"
            strokeWidth="6"
          />
        </g>

        <text className={styles.gooolText} x="209" y="78">
          GOOOL!
        </text>

        <g className={styles.confetti}>
          {confetti.map(([x, y, color], index) => (
            <rect
              key={index}
              x={x}
              y={y}
              width="6"
              height="11"
              rx="1"
              fill={color}
              style={{ "--i": index } as CSSProperties}
            />
          ))}
        </g>

        <ellipse cx="93" cy="197" rx="56" ry="6" fill="#0f172a" opacity=".12" />

        {/* Rear leg: hip, knee, ankle and boot articulate as connected pieces. */}
        <g className={styles.rearLeg}>
          <path
            d="M72 139 Q65 151 59 165"
            fill="none"
            stroke="#0f172a"
            strokeLinecap="round"
            strokeWidth="13"
          />
          <path
            d="M72 139 Q65 151 59 165"
            fill="none"
            stroke="#f8fafc"
            strokeLinecap="round"
            strokeWidth="8"
          />
          <circle
            cx="59"
            cy="165"
            r="6"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2"
          />
          <path
            d="M59 166 Q54 177 57 186"
            fill="none"
            stroke="#0f172a"
            strokeLinecap="round"
            strokeWidth="12"
          />
          <path
            d="M59 166 Q54 177 57 186"
            fill="none"
            stroke="#f8fafc"
            strokeLinecap="round"
            strokeWidth="7"
          />
          <g className={styles.rearBoot}>
            <path
              d="M54 182q-8 0-9 7l-1 5q0 4 5 4h24q6 0 6-5l-2-7q-1-4-6-4Z"
              fill="#0784bd"
              stroke="#0f172a"
              strokeWidth="2.5"
            />
            <path
              d="M49 191h27m-23-8 5 5m2-5 5 5m2-5 5 5"
              fill="none"
              stroke="#b9e9fa"
              strokeLinecap="round"
              strokeWidth="1.5"
            />
          </g>
        </g>

        {/* Shield body uses the club vector. The face crop keeps the mascot's own eyes, brows and smile. */}
        <g className={styles.body}>
          <image
            href="/assets/escudo-carga.svg"
            x="34"
            y="29"
            width="104"
            height="104"
            preserveAspectRatio="xMidYMid meet"
          />
          <image
            href="/assets/loading-mascot-face.png"
            x="55"
            y="52"
            width="56"
            height="56"
            preserveAspectRatio="xMidYMid slice"
            clipPath="url(#badge-face-clip)"
          />
        </g>

        {/* Arms have shoulder, elbow, wrist and open-glove silhouettes. */}
        <g className={styles.leftArm}>
          <path
            d="M47 69Q35 64 27 54"
            fill="none"
            stroke="#0f172a"
            strokeLinecap="round"
            strokeWidth="11"
          />
          <path
            d="M47 69Q35 64 27 54"
            fill="none"
            stroke="#f8fafc"
            strokeLinecap="round"
            strokeWidth="7"
          />
          <circle
            cx="27"
            cy="54"
            r="4.5"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="1.8"
          />
          <path
            d="M27 54Q18 48 15 41"
            fill="none"
            stroke="#0f172a"
            strokeLinecap="round"
            strokeWidth="8"
          />
          <path
            d="M27 54Q18 48 15 41"
            fill="none"
            stroke="#f8fafc"
            strokeLinecap="round"
            strokeWidth="5"
          />
          <path
            d="M12 40q-5-5-3-9 2-2 5 2l2 3-2-11q0-4 3-4 3 0 3 4l2 8 1-11q1-4 4-3 3 1 2 5l-1 12q4-6 7-4 3 2 0 6l-6 9q-3 4-8 2Z"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeLinejoin="round"
            strokeWidth="2.2"
          />
        </g>
        <g className={styles.rightArm}>
          <path
            d="M125 68Q139 58 144 46"
            fill="none"
            stroke="#0f172a"
            strokeLinecap="round"
            strokeWidth="11"
          />
          <path
            d="M125 68Q139 58 144 46"
            fill="none"
            stroke="#f8fafc"
            strokeLinecap="round"
            strokeWidth="7"
          />
          <circle
            cx="144"
            cy="46"
            r="4.5"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="1.8"
          />
          <path
            d="M144 46Q150 37 151 29"
            fill="none"
            stroke="#0f172a"
            strokeLinecap="round"
            strokeWidth="8"
          />
          <path
            d="M144 46Q150 37 151 29"
            fill="none"
            stroke="#f8fafc"
            strokeLinecap="round"
            strokeWidth="5"
          />
          <path
            d="M145 28q-2-7 2-8 3-1 4 4l1 5 2-11q1-4 4-3 3 1 2 5l-1 9 4-8q2-3 5-1 2 2 0 5l-4 8q6-4 8 0 1 3-4 6l-9 5q-5 2-9-2Z"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeLinejoin="round"
            strokeWidth="2.2"
          />
        </g>

        {/* Front leg is the kicking leg; the knee bends first, then the lower leg extends. */}
        <g className={styles.frontLeg}>
          <path
            d="M111 138Q124 148 127 160"
            fill="none"
            stroke="#0f172a"
            strokeLinecap="round"
            strokeWidth="14"
          />
          <path
            d="M111 138Q124 148 127 160"
            fill="none"
            stroke="#f8fafc"
            strokeLinecap="round"
            strokeWidth="9"
          />
          <circle
            cx="127"
            cy="160"
            r="6"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2"
          />
          <g className={styles.shin}>
            <path
              d="M127 160Q141 165 153 164"
              fill="none"
              stroke="#0f172a"
              strokeLinecap="round"
              strokeWidth="13"
            />
            <path
              d="M127 160Q141 165 153 164"
              fill="none"
              stroke="#f8fafc"
              strokeLinecap="round"
              strokeWidth="8"
            />
            <circle
              cx="153"
              cy="164"
              r="4"
              fill="#f8fafc"
              stroke="#0f172a"
              strokeWidth="1.7"
            />
            <g className={styles.frontBoot}>
              <path
                d="M151 158q5-4 11-1l10 5q5 2 3 6l-3 5q-2 3-7 1l-13-5q-5-2-4-6Z"
                fill="#0784bd"
                stroke="#0f172a"
                strokeWidth="2.5"
              />
              <path
                d="m153 161 12 5m-8-8 3 4m2-3 3 4"
                fill="none"
                stroke="#b9e9fa"
                strokeLinecap="round"
                strokeWidth="1.4"
              />
            </g>
          </g>
        </g>

        <g className={styles.ball}>
          <circle cx="183" cy="175" r="10" fill="#fff" stroke="#0f172a" strokeWidth="2" />
          <path d="m183 170 4 3-1 5h-6l-1-5Z" fill="#0f172a" />
          <path d="m175 168 3 2m11 8 3 1m-16 4 3-3" stroke="#0f172a" strokeWidth="1.6" />
        </g>
        <path
          className={styles.impact}
          d="m166 165 3 6 7 1-5 4 1 7-6-4-6 4 2-7-5-4 7-1Z"
          fill="#fbbf24"
          stroke="#fff"
          strokeWidth="1.5"
        />
      </svg>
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
