import { roundedRect } from "@/lib/fixture-plates/shapes";
import { drawCenteredText } from "@/lib/fixture-plates/text";

export function drawFriendlyNote(
  context: CanvasRenderingContext2D,
  {
    compact,
    width,
    y,
  }: {
    compact: boolean;
    width: number;
    y: number;
  },
) {
  const noteWidth = compact ? 780 : 820;
  const noteHeight = compact ? 76 : 82;
  const x = width / 2 - noteWidth / 2;

  context.save();
  context.fillStyle = "#ffffff";
  context.strokeStyle = "#bfdbfe";
  context.lineWidth = 3;
  roundedRect(context, x, y, noteWidth, noteHeight, noteHeight / 2);
  context.fill();
  context.stroke();
  context.restore();

  drawCenteredText(
    context,
    "PARTIDO AMISTOSO · SIN TABLA DE POSICIONES",
    width / 2,
    y + (compact ? 48 : 52),
    {
      color: "#1e40af",
      font: compact ? "800 25px Arial, sans-serif" : "800 28px Arial, sans-serif",
      maxWidth: noteWidth - 64,
    },
  );
}
