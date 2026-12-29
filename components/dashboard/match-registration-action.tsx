import Link from "next/link";
import { CheckCircle2, ListChecks } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { LeagueFixtureMatch } from "@/types/fixture";
import {
  buildMatchRegistrationFormUrl,
  getMatchRegistrationStatusKeyForFixture,
  type MatchRegistrationStatus,
} from "@/lib/match-registration-form";
export function MatchRegistrationAction({
  canRegisterPlayers,
  match,
  registrationStatusByMatchKey,
}: {
  canRegisterPlayers: boolean;
  match: LeagueFixtureMatch;
  registrationStatusByMatchKey: Record<string, MatchRegistrationStatus>;
}) {
  if (!canRegisterPlayers || !match.isClubMatch) {
    return null;
  }

  const registrationStatus =
    registrationStatusByMatchKey[getMatchRegistrationStatusKeyForFixture(match)];

  if (registrationStatus?.registered) {
    return (
      <Badge variant="success" className="w-fit gap-1.5">
        <CheckCircle2 className="size-3.5" />
        Jugadores cargados
        {registrationStatus.playersCount > 0
          ? ` (${registrationStatus.playersCount})`
          : ""}
      </Badge>
    );
  }

  return (
    <Button asChild size="sm" variant="secondary">
      <Link href={buildMatchRegistrationFormUrl(match)}>
        <ListChecks />
        Cargar jugadores
      </Link>
    </Button>
  );
}
