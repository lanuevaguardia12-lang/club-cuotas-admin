import { getArgentinaDateIso } from "@/lib/player-of-match/argentina-date";
import type { FixtureMatchScheduleOverride } from "@/types/fixture";

const time = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Convert absolute kickoffs to club time, leaving legacy local values untouched. */
export function publicSchedule(overrides: FixtureMatchScheduleOverride[]) {
  return overrides.map((item) => {
    if (!/(?:Z|[+-]\d{2}:\d{2})$/i.test(item.dateTime)) return item;
    const date = new Date(item.dateTime);
    return Number.isNaN(date.getTime())
      ? item
      : { ...item, dateTime: getArgentinaDateIso(date) + "T" + time.format(date) };
  });
}
