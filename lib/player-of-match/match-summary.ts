import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { normalizeValue } from "@/lib/player-of-match/eligible-players";
import { parseMatchDate } from "@/lib/player-of-match/format-match";

// The fixture stores the score in home/away order. The MVP card always shows our club first.
export function clubScore(label: string) {
  const score = /^(.*?)\s*(\d+)\s*[-–]\s*(\d+)\s*(.*?)$/.exec(label.trim());
  if (!score) return "";
  const [, home, left, right, away] = score;
  const club = normalizeValue(APP_TEAM_NAME);
  if (normalizeValue(away) === club) return right + " - " + left;
  if (normalizeValue(home) === club || (!home && !away)) return left + " - " + right;
  return "";
}

export function shortMatchDate(value: string, year = false) {
  const date = parseMatchDate(value);
  return date
    ? new Intl.DateTimeFormat("es-AR", {
        day: "2-digit",
        month: "short",
        year: year ? "numeric" : undefined,
        timeZone: "America/Argentina/Buenos_Aires",
      })
        .formatToParts(date)
        .filter((part) => part.type !== "literal")
        .map((part) => part.value)
        .join(" ")
        .replace(".", "")
    : value;
}
