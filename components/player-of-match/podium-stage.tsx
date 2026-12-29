import { Trophy } from "lucide-react";
import type { PlayerOfMatchResult } from "@/types/player-of-match";
import { getOrderedPodium, podiumName } from "@/lib/player-of-match/podium";
import styles from "./mvp.module.css";

export function PodiumStage({ results }: { results: PlayerOfMatchResult[] }) {
  const slots = getOrderedPodium(results);
  return (
    <div className={styles.stage}>
      <div className={styles.portraits} aria-hidden="true">
        {[1, 2, 0].map((i) => {
          const player = slots[i];
          if (!player) return null;
          const src = player.photoDataUrl;
          return (
            <div key={i} data-place={i + 1}>
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={src}
                  alt=""
                  className={
                    src.startsWith("data:image/jpeg") ? styles.framed : styles.cutout
                  }
                />
              ) : (
                <span className={styles.framed}>
                  {podiumName(player.playerName).initials}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className={styles.names}>
        {[1, 0, 2].map((i) => {
          const player = slots[i];
          const label = podiumName(player?.playerName ?? "").surname;
          return (
            <div key={i}>
              <small>
                {i === 0 ? (
                  <>
                    <Trophy size={15} /> MVP
                  </>
                ) : (
                  i + 1 + "º"
                )}
              </small>
              <strong
                title={player?.playerName}
                style={{
                  fontSize: Math.min(i === 0 ? 9 : 6.9, 52 / label.length) + "cqw",
                }}
              >
                {label}
              </strong>
              <span>{player ? player.points + " pts" : "—"}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
