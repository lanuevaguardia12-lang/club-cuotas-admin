"use client";

import { Trophy } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { type PlayerOfMatchData } from "@/types/player-of-match";
import { type TeamProfile } from "@/types/teams";
import { MvpTab } from "@/components/player-of-match/mvp-tab";
import { RankingTab } from "@/components/player-of-match/ranking-tab";
import { StreaksTab } from "@/components/player-of-match/streaks-tab";
import {
  isCurrentPlayerOfMatch,
  isHistoryPlayerOfMatch,
} from "@/lib/player-of-match/match-visibility";

interface PlayerOfMatchContentProps {
  annualMvp: ReactNode;
  openAnnualMvp: ReactNode;
  initialTab: "mvp" | "annual";
  canManage: boolean;
  canVote: boolean;
  data: PlayerOfMatchData;
  teamProfiles?: TeamProfile[];
  voteMode?: "coach" | "fan" | "player";
}

type PlayerOfMatchTab = "mvp" | "annual" | "ranking" | "rachas";

export function PlayerOfMatchContent({
  annualMvp,
  openAnnualMvp,
  initialTab,
  canManage,
  canVote,
  data,
  teamProfiles = [],
  voteMode = "player",
}: PlayerOfMatchContentProps) {
  const [activeTab, setActiveTab] = useState<PlayerOfMatchTab>(initialTab);
  const currentMatches = data.matches.filter(isCurrentPlayerOfMatch);
  const currentMatchIds = new Set(currentMatches.map((match) => match.id));
  const historyMatches = data.matches.filter(
    (match) => isHistoryPlayerOfMatch(match) && !currentMatchIds.has(match.id),
  );
  const hasRankingData =
    data.rankings.mvp.length > 0 ||
    data.rankings.historicalStreaks.length > 0 ||
    data.rankings.streaks.length > 0 ||
    data.rankings.attendance.length > 0;

  const hasMatchData =
    currentMatches.length > 0 || historyMatches.length > 0 || hasRankingData;
  const tabs: { label: string; value: PlayerOfMatchTab }[] = [
    { label: "MVP", value: "mvp" },
    { label: "MVP del año", value: "annual" },
    ...(hasMatchData
      ? [
          { label: "Ranking", value: "ranking" as const },
          { label: "Rachas", value: "rachas" as const },
        ]
      : []),
  ];

  return (
    <section className="grid min-w-0 gap-5 overflow-hidden">
      <nav className="border-border bg-card flex max-w-full min-w-0 gap-1 overflow-x-auto rounded-md border p-1">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            aria-pressed={activeTab === tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={cn(
              "club-pressable rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
              activeTab === tab.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === "mvp" ? openAnnualMvp : null}
      {activeTab === "mvp" && !hasMatchData ? (
        <Card className="border-dashed">
          <CardContent className="p-6 text-center">
            <Trophy className="text-muted-foreground mx-auto size-8" />
            <h2 className="mt-4 text-lg font-semibold">{data.emptyState.title}</h2>
            <p className="text-muted-foreground mt-2 text-sm">
              {data.emptyState.description}
            </p>
          </CardContent>
        </Card>
      ) : null}
      {activeTab === "mvp" && hasMatchData ? (
        <MvpTab
          canManage={canManage}
          canVote={canVote}
          currentPlayerName={
            voteMode === "player" ? data.rankings.currentPlayer?.playerName : undefined
          }
          currentMatches={currentMatches}
          historyMatches={historyMatches}
          teamProfiles={teamProfiles}
          voteMode={voteMode}
        />
      ) : null}
      {activeTab === "annual" ? annualMvp : null}
      {activeTab === "ranking" ? <RankingTab data={data} /> : null}
      {activeTab === "rachas" ? <StreaksTab data={data} /> : null}
    </section>
  );
}
