// Red highlight words in captions/headlines: one normaliser shared by the renderer (theme.ts splitRed) and QA,
// so a red word written with punctuation ("30+", "13–15", "useless?") still matches the drawn token.
export const redKey = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// Red words that match no whole word of the text (they would silently not show).
export const unmatchedRed = (text: string, red: string[]) => {
  const toks = new Set(text.split(/\s+/).map(redKey).filter(Boolean));
  return red.filter((w) => !toks.has(redKey(w)));
};
