import type { PlayerSportsProfile } from "@/types/players";
import { PositionPitch } from "./position-pitch";
import { BootPrints } from "./boot-prints";
import styles from "./sports.module.css";

interface Props {
  name: string;
  sports: Promise<PlayerSportsProfile>;
}

export async function PlayerSportsCard({ name, sports }: Props) {
  const player = await sports;
  const surname = name.trim().split(/\s+/).at(-1) ?? "";
  return (
    <section className={styles.card} aria-labelledby="player-name">
      <div className={styles.stage} aria-hidden="true">
        <span style={{ fontSize: `min(${160 / Math.max(surname.length, 1)}cqw, 28svh)` }}>
          {surname}
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          className={player.photo ? styles.portrait : styles.crest}
          src={player.photo || "/brand/escudo-la-nueva-guardia.png"}
        />
      </div>
      <div className={styles.board}>
        <h1 id="player-name">{name}</h1>
        <dl className={styles.facts}>
          <Stat label="Dorsal" value={player.jerseyNumber || undefined} />
          <Stat label="Partidos" value={player.played} />
          <Stat label="Goles" value={player.goals} />
          <div className={styles.trait}>
            <dt>Posición</dt>
            <dd>
              <PositionPitch position={player.position} />
              {player.position || "—"}
            </dd>
          </div>
          <div className={styles.trait}>
            <dt>Pie hábil</dt>
            <dd>
              <BootPrints foot={player.preferredFoot} />
              {player.preferredFoot || "—"}
            </dd>
          </div>
        </dl>
        <dl className={styles.awards}>
          <Stat label="MVP" value={player.mvps} />
          <Stat label="Racha máxima" value={player.bestStreak} />
          <Stat label="Racha activa" value={player.currentStreak} />
        </dl>
      </div>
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
