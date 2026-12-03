import type { CSSProperties } from "react";

import styles from "./goal-loading-animation.module.css";

const confetti = [
  [238, 46, "#148bd0"],
  [269, 24, "#f2bd31"],
  [302, 44, "#4bb36a"],
  [328, 30, "#e6535f"],
  [252, 73, "#e6535f"],
  [290, 67, "#148bd0"],
  [323, 78, "#f2bd31"],
  [226, 84, "#4bb36a"],
] as const;

export function GoalLoadingAnimation() {
  return (
    <div className={styles.loaderWrapper} aria-hidden="true">
      <svg className={styles.animStage} viewBox="0 0 360 320" role="presentation">
        <defs>
          <linearGradient id="goal-net" x1="0" x2="1" y1="0" y2="1">
            <stop stopColor="#edf8ff" />
            <stop offset="1" stopColor="#c8e8fb" />
          </linearGradient>
          <clipPath id="mascot-face-clip">
            <circle cx="105" cy="194" r="30" />
          </clipPath>
        </defs>

        <g className={styles.goal}>
          <path
            d="M222 133 330 130 346 143 346 239 222 239Z"
            fill="url(#goal-net)"
            fillOpacity=".55"
            stroke="#1684bf"
            strokeLinejoin="round"
            strokeWidth="5"
          />
          <path
            d="m222 133 30 19v87m78-109-17 18v91m-91-52h124m-124 25h124m-91-69 19 96m18-97 13 97m18-98 6 98"
            fill="none"
            stroke="#55a9d2"
            strokeWidth="1.5"
          />
          <path
            d="M222 133h108v106H222Z"
            fill="none"
            stroke="#13539b"
            strokeLinejoin="round"
            strokeWidth="6"
          />
        </g>

        <text className={styles.gooolText} x="278" y="105" textAnchor="middle">
          GOOOL
        </text>

        <g className={styles.confetti}>
          {confetti.map(([x, y, color], index) => (
            <rect
              key={index}
              x={x}
              y={y}
              width="7"
              height="12"
              rx="1"
              fill={color}
              style={{ "--i": index } as CSSProperties}
            />
          ))}
        </g>

        <ellipse cx="105" cy="270" rx="57" ry="7" fill="#0f172a" opacity=".12" />

        <g className={styles.mascot}>
          <g className={styles.rearLeg}>
            <path
              d="M83 245Q76 260 73 272"
              fill="none"
              stroke="#092f73"
              strokeLinecap="round"
              strokeWidth="12"
            />
            <path
              d="M83 245Q76 260 73 272"
              fill="none"
              stroke="#1684bf"
              strokeLinecap="round"
              strokeWidth="7"
            />
            <path
              d="M73 270q-9 0-10 7l-1 4q0 4 5 4h25q5 0 5-5l-2-6q-1-4-6-4Z"
              fill="#0784bd"
              stroke="#092f73"
              strokeWidth="2.4"
            />
            <path
              d="M68 278h23m-18-7 4 5m3-5 4 5m3-5 4 5"
              fill="none"
              stroke="#b9e9fa"
              strokeLinecap="round"
              strokeWidth="1.4"
            />
          </g>

          <g className={styles.frontLeg}>
            <path
              d="M126 245Q136 257 140 270"
              fill="none"
              stroke="#092f73"
              strokeLinecap="round"
              strokeWidth="12"
            />
            <path
              d="M126 245Q136 257 140 270"
              fill="none"
              stroke="#1684bf"
              strokeLinecap="round"
              strokeWidth="7"
            />
            <g className={styles.frontBoot}>
              <path
                d="M138 266q5-4 11-1l11 5q5 2 3 6l-3 5q-2 3-7 1l-14-5q-5-2-4-6Z"
                fill="#0784bd"
                stroke="#092f73"
                strokeWidth="2.4"
              />
              <path
                d="m141 269 12 5m-8-8 3 4m2-3 3 4"
                fill="none"
                stroke="#b9e9fa"
                strokeLinecap="round"
                strokeWidth="1.4"
              />
            </g>
          </g>

          <image
            href="/assets/escudo-carga.svg"
            x="49"
            y="139"
            width="112"
            height="112"
          />
          <image
            href="/assets/loading-mascot-face.png"
            x="73"
            y="164"
            width="60"
            height="60"
            preserveAspectRatio="xMidYMid slice"
            clipPath="url(#mascot-face-clip)"
          />

          <g className={styles.faceFeatures} stroke="#092f73" strokeLinecap="round">
            <path
              d="M85 173Q92 168 100 172M110 172Q118 168 125 173"
              fill="none"
              strokeWidth="3"
            />
            <ellipse cx="93" cy="184" rx="7" ry="9" fill="#fff" strokeWidth="2" />
            <ellipse cx="117" cy="184" rx="7" ry="9" fill="#fff" strokeWidth="2" />
            <circle cx="94" cy="185" r="4" fill="#159bd1" stroke="none" />
            <circle cx="118" cy="185" r="4" fill="#159bd1" stroke="none" />
            <circle cx="95" cy="185" r="2" fill="#111827" stroke="none" />
            <circle cx="119" cy="185" r="2" fill="#111827" stroke="none" />
            <circle cx="96" cy="183" r="1.2" fill="#fff" stroke="none" />
            <circle cx="120" cy="183" r="1.2" fill="#fff" stroke="none" />
            <path
              d="M92 198Q105 193 118 198Q116 211 105 213Q94 211 92 198Z"
              fill="#8e242e"
              strokeWidth="2"
            />
            <path
              d="M95 198Q105 201 115 198L114 202Q105 205 96 202Z"
              fill="#fff"
              stroke="none"
            />
            <path
              d="M101 208Q108 204 113 207Q110 212 104 212Z"
              fill="#f05a63"
              stroke="none"
            />
          </g>

          <g className={styles.armsCrossed}>
            <path
              d="M58 180Q62 205 105 215"
              fill="none"
              stroke="#0f172a"
              strokeLinecap="round"
              strokeWidth="12"
            />
            <path
              d="M58 180Q62 205 105 215"
              fill="none"
              stroke="#f8fafc"
              strokeLinecap="round"
              strokeWidth="7"
            />
            <path
              d="M149 180Q145 205 102 215"
              fill="none"
              stroke="#0f172a"
              strokeLinecap="round"
              strokeWidth="12"
            />
            <path
              d="M149 180Q145 205 102 215"
              fill="none"
              stroke="#f8fafc"
              strokeLinecap="round"
              strokeWidth="7"
            />
            <path
              d="M99 211q-8-8-16-2-6 5 1 12 7 7 16 2 9 5 16-2 7-7 1-12-8-6-16 2Z"
              fill="#f8fafc"
              stroke="#0f172a"
              strokeWidth="2.5"
            />
          </g>

          <g className={styles.armsRun}>
            <g className={styles.leftRunArm}>
              <path
                d="M60 177Q40 164 36 145"
                fill="none"
                stroke="#0f172a"
                strokeLinecap="round"
                strokeWidth="12"
              />
              <path
                d="M60 177Q40 164 36 145"
                fill="none"
                stroke="#f8fafc"
                strokeLinecap="round"
                strokeWidth="7"
              />
              <path
                d="M29 139q-7-5-4-11 3-4 9 0l6 5q6 5 1 12-6 7-12 2Z"
                fill="#f8fafc"
                stroke="#0f172a"
                strokeWidth="2.5"
              />
            </g>
            <g className={styles.rightRunArm}>
              <path
                d="M148 177Q169 165 173 145"
                fill="none"
                stroke="#0f172a"
                strokeLinecap="round"
                strokeWidth="12"
              />
              <path
                d="M148 177Q169 165 173 145"
                fill="none"
                stroke="#f8fafc"
                strokeLinecap="round"
                strokeWidth="7"
              />
              <path
                d="M166 139q-7-5-3-11 3-4 9 0l6 5q6 5 1 12-6 7-12 2Z"
                fill="#f8fafc"
                stroke="#0f172a"
                strokeWidth="2.5"
              />
            </g>
          </g>

          <g className={styles.armsCelebrate}>
            <path
              d="M60 178Q38 157 31 130"
              fill="none"
              stroke="#0f172a"
              strokeLinecap="round"
              strokeWidth="12"
            />
            <path
              d="M60 178Q38 157 31 130"
              fill="none"
              stroke="#f8fafc"
              strokeLinecap="round"
              strokeWidth="7"
            />
            <path
              d="M24 124q-7-5-3-11 3-4 9 0l6 5q6 5 1 12-6 7-12 2Z"
              fill="#f8fafc"
              stroke="#0f172a"
              strokeWidth="2.5"
            />
            <path
              d="M148 178Q170 157 177 130"
              fill="none"
              stroke="#0f172a"
              strokeLinecap="round"
              strokeWidth="12"
            />
            <path
              d="M148 178Q170 157 177 130"
              fill="none"
              stroke="#f8fafc"
              strokeLinecap="round"
              strokeWidth="7"
            />
            <path
              d="M170 124q-7-5-3-11 3-4 9 0l6 5q6 5 1 12-6 7-12 2Z"
              fill="#f8fafc"
              stroke="#0f172a"
              strokeWidth="2.5"
            />
          </g>
        </g>

        <g className={styles.ball}>
          <circle
            cx="199"
            cy="270"
            r="12"
            fill="#fff"
            stroke="#111827"
            strokeWidth="2.4"
          />
          <path d="m199 264 5 3-1 6h-7l-2-5Z" fill="#111827" />
          <path d="m192 260-5-4m17 17 6 2m-16 6-4 5" stroke="#111827" strokeWidth="2" />
        </g>
        <path
          className={styles.impact}
          d="m184 250 4 8 8 1-6 6 2 8-8-5-7 5 2-8-6-6 8-1Z"
          fill="#fbbf24"
          stroke="#fff"
          strokeWidth="1.5"
        />

        <g className={styles.sigh} fill="#9ab8cf">
          <circle cx="155" cy="158" r="3" />
          <circle cx="164" cy="151" r="4" />
          <path
            d="M174 142q11-7 17 1-1 8-13 8Z"
            fill="#fff"
            stroke="#9ab8cf"
            strokeWidth="1.5"
          />
        </g>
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
