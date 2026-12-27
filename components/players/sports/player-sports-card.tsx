import type { PlayerSportsProfile } from "@/types/players";
import { savedFraming } from "@/lib/players/photo-framing";
import { PositionPitch } from "./position-pitch";
import { BootPrints } from "./boot-prints";
import { AttendanceStreak } from "./attendance-streak";
import { MvpAward } from "./mvp-award";
import styles from "./sports.module.css";

interface Props {
  name: string;
  sports: Promise<PlayerSportsProfile>;
  personal?: boolean;
}

export async function PlayerSportsCard({ name, sports, personal }: Props) {
  const player = await sports;
  const surname = name.trim().split(/\s+/).at(-1) ?? "";
  // Old uploads were cropped to opaque square JPEGs.
  const framed = player.photo?.startsWith("data:image/jpeg");
  const framing = savedFraming(name, player.photo);
  return (
    <section
      className={personal ? styles.personal : styles.card}
      aria-labelledby="player-name"
    >
      <div className={styles.stage}>
        <span
          aria-hidden="true"
          className={styles.surname}
          style={{ fontSize: `min(${156 / Math.max(surname.length, 1)}cqw, 23svh)` }}
        >
          {surname}
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          style={
            framing.zoom !== 1
              ? {
                  height: framing.zoom * 100 + "%",
                  top: (0.5 + framing.y - framing.zoom / 2) * 100 + "%",
                  width: "auto",
                  maxWidth: "none",
                  left: "50%",
                  transform:
                    "translateX(" +
                    (-50 + (100 * framing.x) / (0.87 * framing.zoom)) +
                    "%)",
                }
              : undefined
          }
          className={
            !player.photo ? styles.crest : framed ? styles.framed : styles.portrait
          }
          src={player.photo || "/brand/escudo-la-nueva-guardia.png"}
        />
        <MvpAward wins={player.mvps} />
        <h1 id="player-name">{name}</h1>
      </div>
      <dl className={styles.stats}>
        <Stat label="Dorsal" value={player.jerseyNumber || undefined} />
        <Stat label="Partidos" value={player.played} />
        <Stat label="Goles" value={player.goals} />
      </dl>
      <AttendanceStreak current={player.currentStreak} best={player.bestStreak} />
      <dl className={styles.traits}>
        <div>
          <dt>Posición</dt>
          <dd>
            <PositionPitch position={player.position} />
            {player.position || "—"}
          </dd>
        </div>
        <div>
          <dt>Pie hábil</dt>
          <dd>
            <BootPrints foot={player.preferredFoot} />
            {player.preferredFoot || "—"}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function Stat({ label, value }: { label: string; value?: string | number }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value ?? "—"}</dd>
    </div>
  );
}
