import { type AttemptRow, puzzleStats } from "@/lib/puzzle-stats";

let nextId = 1;
function attempt(puzzle_id: number, user_id: string, minute: number, success = false, distance: number | null = null): AttemptRow {
  return {
    id: nextId++,
    puzzle_id,
    user_id,
    success,
    distance,
    created_at: `2026-12-01T10:${String(minute).padStart(2, "0")}:00Z`,
  };
}

describe("puzzleStats", () => {
  test("no attempts, no stats", () => {
    expect(puzzleStats([]).size).toBe(0);
  });

  test("counts players, winners, best distance and tries to win", () => {
    const stats = puzzleStats([
      // ana wins on her 2nd try, then gets a better one
      attempt(1, "ana", 1),
      attempt(1, "ana", 2, true, 50),
      attempt(1, "ana", 3, true, 45),
      // ben wins on his 4th try
      attempt(1, "ben", 1),
      attempt(1, "ben", 2),
      attempt(1, "ben", 3),
      attempt(1, "ben", 4, true, 48),
      // cam never wins
      attempt(1, "cam", 5),
      // other puzzle
      attempt(2, "ana", 6, true, 30),
    ]);

    expect(stats.get(1)).toEqual({ players: 3, winners: 2, bestDistance: 45, avgTriesToWin: 3 });
    expect(stats.get(2)).toEqual({ players: 1, winners: 1, bestDistance: 30, avgTriesToWin: 1 });
  });

  test("order of the rows doesn't matter", () => {
    const stats = puzzleStats([attempt(1, "ana", 9, true, 40), attempt(1, "ana", 1)]);
    expect(stats.get(1)?.avgTriesToWin).toBe(2);
  });

  test("nobody won", () => {
    expect(puzzleStats([attempt(1, "ana", 1)]).get(1)).toEqual({
      players: 1,
      winners: 0,
      bestDistance: null,
      avgTriesToWin: null,
    });
  });
});
