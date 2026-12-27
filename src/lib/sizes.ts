/** How a converted file compares with its original. */
export function sizeChange(original: number, converted: number) {
  const ratio = original ? (converted - original) / original : 0;
  // Anything that would read "0%" counts as unchanged
  const kind =
    Math.abs(ratio) < 0.005 ? "same" : ratio < 0 ? "smaller" : "larger";
  return { kind, ratio: Math.abs(ratio) } as const;
}
