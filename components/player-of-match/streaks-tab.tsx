import { Percent } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StreakFlame } from "@/components/ui/streak-flame";
import { type PlayerOfMatchData } from "@/types/player-of-match";
import { HistoricalStreakPodium } from "@/components/player-of-match/historical-streak-podium";
import { StreakRankingTable } from "@/components/player-of-match/streak-ranking-table";
import { RankingList } from "@/components/player-of-match/ranking-list";
import { PlayerAvatar } from "@/components/player-of-match/player-avatar";
import { formatPercent } from "@/lib/player-of-match/format-match";

export function StreaksTab({ data }: { data: PlayerOfMatchData }) {
  const current = data.rankings.currentPlayer;

  return (
    <section className="grid min-w-0 gap-5">
      <div className="club-animate-fade-up">
        <p className="text-muted-foreground text-sm font-medium">Rachas y asistencia</p>
        <h2 className="mt-1 text-xl font-semibold tracking-normal text-balance">
          Ranking de jugadores con mayor cantidad de asistencia consecutiva
        </h2>
        <p className="text-muted-foreground mt-2 text-sm">
          Incluye partidos amistosos, copa y liga desde el inicio del campeonato.
        </p>
      </div>

      {current ? (
        <Card className="overflow-hidden">
          <CardContent className="from-primary to-secondary text-primary-foreground grid gap-4 bg-linear-to-br p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
            <PlayerAvatar
              className="size-16 border-2"
              name={current.playerName}
              photoDataUrl={current.photoDataUrl}
            />
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-medium text-white/80">
                <StreakFlame active={current.currentStreak > 0} />
                Tu racha
              </p>
              <h2 className="mt-1 text-xl font-semibold text-balance">
                Tenés {current.currentStreak} partidos consecutivos
              </h2>
              <p className="mt-1 text-sm text-white/80">
                {current.playerName} · puesto #{current.streakRank ?? "-"} en rachas
              </p>
              <p className="mt-1 text-xs font-medium text-white/75">
                Tu récord histórico: {current.bestStreak} partidos.
              </p>
            </div>
            <div
              key={current.currentStreak}
              className="club-animate-pop-in grid size-16 place-items-center rounded-md bg-white text-2xl font-semibold text-[#012f77]"
            >
              {current.currentStreak}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <HistoricalStreakPodium rows={data.rankings.historicalStreaks.slice(0, 3)} />

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <StreakFlame
                active={data.rankings.streaks.some((row) => row.currentStreak > 0)}
              />
              Rachas al día de hoy
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <StreakRankingTable rows={data.rankings.streaks} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Percent className="text-primary size-5" />
              Asistencia
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <RankingList
              emptyText="Todavía no hay asistencia para mostrar."
              rows={data.rankings.attendance.map((row) => ({
                detail: `${row.attendedMatches}/${row.totalMatches} partidos asistidos`,
                key: row.playerId,
                name: row.playerName,
                photoDataUrl: row.photoDataUrl,
                rank: row.rank,
                value: formatPercent(row.attendanceRate),
              }))}
            />
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
