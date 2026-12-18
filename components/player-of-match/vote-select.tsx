import { CheckCircle2 } from "lucide-react";
import { type UseFormRegisterReturn } from "react-hook-form";
import { cn } from "@/lib/utils";
import { normalizeValue } from "@/lib/player-of-match/eligible-players";

export function VoteSelect({
  disabledOption,
  error,
  label,
  players,
  registration,
  selected,
}: {
  disabledOption?: string;
  error?: string;
  label: string;
  players: string[];
  registration: UseFormRegisterReturn;
  selected: boolean;
}) {
  return (
    <label className="grid gap-2 text-sm">
      <span className="flex items-center gap-2 font-medium">
        {label}
        {selected ? (
          <CheckCircle2
            className="club-animate-pop-in text-primary size-4"
            aria-hidden="true"
          />
        ) : null}
      </span>
      <select
        className={cn(
          "border-input bg-background focus-visible:ring-ring h-10 rounded-md border px-3 text-sm transition-[border-color,background-color,box-shadow] outline-none focus-visible:ring-2",
          selected
            ? "club-animate-select-pop border-primary bg-primary/5 shadow-sm"
            : undefined,
        )}
        {...registration}
      >
        <option value="">Elegí un jugador</option>
        {players.map((player) => (
          <option
            key={player}
            value={player}
            disabled={normalizeValue(player) === normalizeValue(disabledOption)}
          >
            {player}
          </option>
        ))}
      </select>
      {error ? <span className="text-destructive text-xs">{error}</span> : null}
    </label>
  );
}
