import { isPlayerPosition, type PlayerPosition } from "@/lib/player-positions";

// Attack runs left to right. Unspecified wings light up on both sides.
const locations: Record<PlayerPosition, [number, number][]> = {
  Arquero: [[12, 55]],
  "Defensor Central": [[34, 55]],
  "Lateral Izquierdo": [[38, 18]],
  "Lateral Derecho": [[38, 92]],
  "Mediocampista central": [[72, 55]],
  Volante: [[88, 55]],
  "Mediocampista por afuera": [
    [85, 18],
    [85, 92],
  ],
  "Mediocampista ofensivo": [[107, 55]],
  Extremo: [
    [124, 18],
    [124, 92],
  ],
  "Delantero centro": [[137, 55]],
};

export function PositionPitch({ position }: { position?: string }) {
  const points = position && isPlayerPosition(position) ? locations[position] : [];
  return (
    <svg
      viewBox="0 0 160 110"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
    >
      <path d="M2 2h156v106H2z M80 2v106 M2 25h24v60H2 M158 25h-24v60h24 M2 42h9v26H2 M158 42h-9v26h9" />
      <circle cx="80" cy="55" r="15" />
      {points.map(([x, y]) => (
        <g key={y} fill="currentColor" stroke="none">
          <rect
            x={Math.max(2, Math.min(x - 21, 116))}
            y={y === 55 ? 2 : y - 16}
            width="42"
            height={y === 55 ? 106 : 32}
            opacity=".26"
          />
          <circle cx={x} cy={y} r="7" />
        </g>
      ))}
    </svg>
  );
}
