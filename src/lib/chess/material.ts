import type { Move } from "chess.js";

export const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
};

export interface MaterialSummary {
  /** Enemy pieces white has captured, piece-type chars, most valuable first. */
  capturedByWhite: string[];
  /** Enemy pieces black has captured, piece-type chars, most valuable first. */
  capturedByBlack: string[];
  /** Positive: white is ahead by this many points. Negative: black is ahead. */
  advantage: number;
}

export function summarizeMaterial(history: Move[]): MaterialSummary {
  const capturedByWhite: string[] = [];
  const capturedByBlack: string[] = [];

  for (const move of history) {
    if (!move.captured) continue;
    if (move.color === "w") {
      capturedByWhite.push(move.captured);
    } else {
      capturedByBlack.push(move.captured);
    }
  }

  const byValueDesc = (a: string, b: string) => PIECE_VALUES[b] - PIECE_VALUES[a];
  capturedByWhite.sort(byValueDesc);
  capturedByBlack.sort(byValueDesc);

  const whiteMaterial = capturedByWhite.reduce((sum, p) => sum + PIECE_VALUES[p], 0);
  const blackMaterial = capturedByBlack.reduce((sum, p) => sum + PIECE_VALUES[p], 0);

  return {
    capturedByWhite,
    capturedByBlack,
    advantage: whiteMaterial - blackMaterial,
  };
}
