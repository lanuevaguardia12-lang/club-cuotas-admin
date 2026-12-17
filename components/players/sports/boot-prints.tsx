import type { PreferredFoot } from "@/lib/preferred-foot";

const studs = [
  [77, 14],
  [91, 23],
  [70, 31],
  [96, 40],
  [74, 48],
  [91, 55],
  [76, 80],
  [87, 80],
  [75, 94],
  [87, 94],
];

export function BootPrints({ foot }: { foot?: PreferredFoot }) {
  return (
    <svg viewBox="0 0 116 110" aria-hidden="true">
      {["Izquierdo", "Derecho"].map((side) => (
        <g
          key={side}
          transform={side === "Izquierdo" ? "translate(116 0) scale(-1 1)" : undefined}
          fill={foot === side || foot === "Ambos" ? "currentColor" : "#476486"}
        >
          <path d="M79 3C66 3 62 18 62 31c0 14 6 22 6 34 0 8-3 14-3 23 0 12 6 19 16 19s15-8 15-19c0-14 4-24 7-36 4-14 1-29-7-39C91 6 85 3 79 3Z" />
          {studs.map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="4" fill="#071b37" />
          ))}
        </g>
      ))}
    </svg>
  );
}
