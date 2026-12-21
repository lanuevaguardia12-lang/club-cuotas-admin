import "server-only";

export const COACH_RECORDS_EMAIL_TO =
  process.env.COACH_RECORDS_EMAIL_TO ?? "lanuevaguardia12@gmail.com";

export const COACH_RECORDS_EMAIL_CC = parseCommaSeparatedValues(
  process.env.COACH_RECORDS_EMAIL_CC,
);

function parseCommaSeparatedValues(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
