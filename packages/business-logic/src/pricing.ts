export type PricedLine = {
  quantity: number;
  unitPrice: number;
};

export function calculateQuoteTotal(lines: PricedLine[]): number {
  return lines.reduce(
    (total, line) => total + line.quantity * line.unitPrice,
    0,
  );
}
