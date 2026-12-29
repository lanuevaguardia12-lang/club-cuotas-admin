export function drawCenteredText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  { color, font, maxWidth }: { color: string; font: string; maxWidth?: number },
) {
  context.save();
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  context.fillStyle = color;
  context.font = font;
  context.fillText(text, x, y, maxWidth);
  context.restore();
}
export function display(size: number) {
  return size + 'px "Club Anton", Impact, sans-serif';
}
