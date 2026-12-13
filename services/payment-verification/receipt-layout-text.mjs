/** Restore decimal separators when the receipt prints cents smaller and above the baseline. */
export function receiptLayoutText(blocks) {
  return blocks
    .flatMap((block) =>
      block.paragraphs.flatMap((paragraph) =>
        paragraph.lines.map((line) => {
          const text = line.text.trim();
          if (!/^\$\s*[\d.\s]+$/.test(text)) return text;
          const symbols = line.words.flatMap((word) => word.symbols);
          const digits = symbols.filter((symbol) => /^\d$/.test(symbol.text));
          if (digits.length < 2) return text;
          const height = ({ bbox }) => bbox.y1 - bbox.y0;
          const fullHeight = Math.max(...digits.map(height));
          const baseline = Math.max(...digits.map((digit) => digit.bbox.y1));
          const raised = digits.filter(
            (digit) =>
              height(digit) < fullHeight * 0.8 &&
              baseline - digit.bbox.y1 > fullHeight * 0.2,
          );
          if (!raised.length) return text;
          if (
            raised.length !== 2 ||
            raised[0] !== digits.at(-2) ||
            raised[1] !== digits.at(-1)
          )
            throw new Error("Ambiguous raised digits in receipt amount");
          const whole = symbols
            .slice(0, symbols.indexOf(raised[0]))
            .map((symbol) => symbol.text)
            .join("");
          return whole + "," + raised.map((symbol) => symbol.text).join("");
        }),
      ),
    )
    .join("\n");
}
