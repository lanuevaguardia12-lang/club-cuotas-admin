import { formatPlateDate } from "@/lib/fixture-plates/labels";

export function formatResultDate(value?: string) {
  if (!value) {
    return "Fecha a definir";
  }

  const date = new Date(`${value}T12:00:00-03:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return formatPlateDate(date);
}
