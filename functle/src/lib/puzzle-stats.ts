export type AttemptRow = {
  id: number;
  puzzle_id: number;
  user_id: string;
  success: boolean;
  distance: number | null;
  created_at: string;
};

export type PuzzleStats = {
  players: number;
  winners: number;
  bestDistance: number | null;
  // average submits it took winners to get their first win
  avgTriesToWin: number | null;
};

// stats for every puzzle that has attempts, keyed by puzzle id
export function puzzleStats(attempts: AttemptRow[]): Map<number, PuzzleStats> {
  const sorted = [...attempts].sort(
    (a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id,
  );

  // puzzle id -> user id -> what we know about that player
  const byPuzzle = new Map<number, Map<string, { tries: number; triesToWin: number | null }>>();
  const best = new Map<number, number>();

  for (const a of sorted) {
    let players = byPuzzle.get(a.puzzle_id);
    if (!players) {
      players = new Map();
      byPuzzle.set(a.puzzle_id, players);
    }
    const p = players.get(a.user_id) ?? { tries: 0, triesToWin: null };
    p.tries++;
    if (a.success && p.triesToWin === null) p.triesToWin = p.tries;
    players.set(a.user_id, p);

    if (a.success && a.distance !== null) {
      const current = best.get(a.puzzle_id);
      if (current === undefined || a.distance < current) best.set(a.puzzle_id, a.distance);
    }
  }

  const stats = new Map<number, PuzzleStats>();
  for (const [puzzleId, players] of byPuzzle) {
    const wins = [...players.values()].flatMap((p) => (p.triesToWin === null ? [] : [p.triesToWin]));
    stats.set(puzzleId, {
      players: players.size,
      winners: wins.length,
      bestDistance: best.get(puzzleId) ?? null,
      avgTriesToWin: wins.length ? wins.reduce((s, n) => s + n, 0) / wins.length : null,
    });
  }
  return stats;
}
