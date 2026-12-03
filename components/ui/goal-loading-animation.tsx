import Image from "next/image";
import type { CSSProperties } from "react";

const confetti = [
  { x: -35, y: -42, color: "#f4ce0f", delay: "0ms" },
  { x: -17, y: -58, color: "#0094dc", delay: "25ms" },
  { x: 0, y: -48, color: "#c10202", delay: "50ms" },
  { x: 18, y: -60, color: "#55a630", delay: "10ms" },
  { x: 36, y: -41, color: "#f4ce0f", delay: "40ms" },
  { x: -43, y: -15, color: "#c10202", delay: "35ms" },
  { x: 43, y: -19, color: "#0094dc", delay: "15ms" },
  { x: -25, y: 7, color: "#55a630", delay: "45ms" },
  { x: 27, y: 4, color: "#c10202", delay: "30ms" },
];

export function GoalLoadingAnimation() {
  return (
    <div className="club-goal-loading" aria-hidden="true">
      <div className="club-goal-loading__goal">
        <span className="club-goal-loading__net" />
      </div>

      <div className="club-goal-loading__rig">
        <div className="club-goal-loading__body">
          <Image
            className="club-goal-loading__part club-goal-loading__leg-left"
            src="/mascot/goal-leg-left.png"
            width={594}
            height={561}
            alt=""
            priority
          />
          <Image
            className="club-goal-loading__part club-goal-loading__leg-right"
            src="/mascot/goal-leg-right.png"
            width={594}
            height={561}
            alt=""
            priority
          />
          <Image
            className="club-goal-loading__part club-goal-loading__arm-left"
            src="/mascot/goal-arm-left.png"
            width={594}
            height={561}
            alt=""
            priority
          />
          <Image
            className="club-goal-loading__part club-goal-loading__arm-right"
            src="/mascot/goal-arm-right.png"
            width={594}
            height={561}
            alt=""
            priority
          />
          <Image
            className="club-goal-loading__part club-goal-loading__torso"
            src="/mascot/goal-torso.png"
            width={594}
            height={561}
            alt=""
            priority
          />
        </div>
      </div>

      <Image
        className="club-goal-loading__ball"
        src="/mascot/soccer-ball.png"
        width={96}
        height={84}
        alt=""
        priority
      />

      <span className="club-goal-loading__word">GOOOL</span>

      {confetti.map((piece, index) => (
        <span
          key={index}
          className="club-goal-loading__confetti"
          style={
            {
              "--club-confetti-x": `${piece.x}px`,
              "--club-confetti-y": `${piece.y}px`,
              "--club-confetti-color": piece.color,
              animationDelay: piece.delay,
            } as CSSProperties
          }
        />
      ))}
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
