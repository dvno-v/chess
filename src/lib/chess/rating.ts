export const MIN_RATING = 400;
export const MAX_RATING = 2850;

/**
 * Stockfish's UCI_Elo only goes down to 1320 (it's still a very strong
 * engine even when "limited"). Below that we fall back to the legacy
 * Skill Level option plus a shallow search depth to approximate weaker,
 * more human-like blundering play down toward beginner strength.
 */
export interface StrengthConfig {
  rating: number;
  useElo: boolean;
  skillLevel: number;
  depth: number;
  moveTimeMs: number;
}

export function ratingToStrength(rating: number): StrengthConfig {
  const clamped = Math.min(MAX_RATING, Math.max(MIN_RATING, Math.round(rating)));
  const eloFloor = 1320;

  if (clamped > eloFloor) {
    return {
      rating: clamped,
      useElo: true,
      skillLevel: 20,
      depth: 18,
      moveTimeMs: 700,
    };
  }

  const t = (clamped - MIN_RATING) / (eloFloor - MIN_RATING); // 0..1
  return {
    rating: clamped,
    useElo: false,
    skillLevel: Math.round(t * 20),
    depth: Math.max(1, Math.round(1 + t * 7)),
    moveTimeMs: Math.round(150 + t * 350),
  };
}

export const RATING_PRESETS = [
  { label: "New player", rating: 500 },
  { label: "Casual", rating: 900 },
  { label: "Club player", rating: 1320 },
  { label: "Strong club", rating: 1800 },
  { label: "Expert", rating: 2200 },
  { label: "Master", rating: 2600 },
] as const;
