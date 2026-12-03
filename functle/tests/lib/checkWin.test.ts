import { checkWin } from "@/lib/checkWin";
import type { MathPoint, Obstacle } from "@/lib/Types";

const start: MathPoint = { x: 0, y: 0 };
const line: MathPoint[] = [
  { x: 0, y: 0 },
  { x: 10, y: 10 },
];

const circle: Obstacle = { shape: "circle", x: 5, y: 5, radius: 1 };
const offPathCircle: Obstacle = { shape: "circle", x: 5, y: 20, radius: 1 };

describe("checkWin", () => {
  test("wins when the function reaches the winning point", () => {
    expect(checkWin(line, [], start, { x: 10, y: 10 })).toEqual({
      won: true,
      reason: "win",
    });
  });

  test("wins within the target tolerance", () => {
    expect(checkWin(line, [], start, { x: 10, y: 11 }, 1)).toEqual({
      won: true,
      reason: "win",
    });
    expect(checkWin(line, [], start, { x: 10, y: 12 }, 1)).toEqual({
      won: false,
      reason: "missed",
    });
  });

  test("wins when the target lies between sampled points", () => {
    expect(checkWin(line, [], start, { x: 5, y: 5 }, 0.01)).toEqual({
      won: true,
      reason: "win",
    });
  });

  test("misses when the function does not reach the winning point", () => {
    expect(checkWin(line, [], start, { x: 10, y: 20 })).toEqual({
      won: false,
      reason: "missed",
    });
  });

  test("misses when the function does not reach the start point", () => {
    expect(checkWin(line, [], { x: 0, y: 5 }, { x: 10, y: 10 })).toEqual({
      won: false,
      reason: "missed",
    });
  });

  test("accepts both endpoints within tolerance", () => {
    expect(checkWin(line, [], { x: 0, y: 1 }, { x: 10, y: 11 }, 1)).toEqual({
      won: true,
      reason: "win",
    });
    expect(checkWin(line, [], { x: 0, y: 2 }, { x: 10, y: 10 }, 1)).toEqual({
      won: false,
      reason: "missed",
    });
  });

  test("collides even when the winning point is reached", () => {
    expect(checkWin(line, [circle], start, { x: 10, y: 10 })).toEqual({
      won: false,
      reason: "collision",
    });
  });

  test("collision takes priority over missing the winning point", () => {
    expect(checkWin(line, [circle], start, { x: 10, y: 20 })).toEqual({
      won: false,
      reason: "collision",
    });
  });

  test("wins when obstacles are clear of the path", () => {
    expect(checkWin(line, [offPathCircle], start, { x: 10, y: 10 })).toEqual({
      won: true,
      reason: "win",
    });
  });

  test("detects a winning point on a later segment", () => {
    const points: MathPoint[] = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 5, y: 5 },
    ];
    expect(checkWin(points, [], start, { x: 5, y: 5 })).toEqual({
      won: true,
      reason: "win",
    });
  });

  test("invalid paths cannot win", () => {
    expect(checkWin([], [], start, { x: 0, y: 0 })).toEqual({
      won: false,
      reason: "invalid",
    });
    expect(checkWin([{ x: 0, y: 0 }], [], start, { x: 0, y: 0 })).toEqual({
      won: false,
      reason: "invalid",
    });
  });

  test("start and winning points cannot share an x value", () => {
    expect(checkWin(line, [], { x: 1, y: 1 }, { x: 1, y: 2 })).toEqual({
      won: false,
      reason: "invalid",
    });
  });

  test("invalid targets or tolerances cannot win", () => {
    expect(checkWin(line, [], start, { x: NaN, y: 10 })).toEqual({
      won: false,
      reason: "invalid",
    });
    expect(checkWin(line, [], start, { x: 10, y: 10 }, -1)).toEqual({
      won: false,
      reason: "invalid",
    });
  });
});
