import {
  toScreen,
  pointsToScreen,
  valuesToPoints,
} from "@/lib/graphTransform";
import {
  MIN_X,
  MIN_Y,
  PLOT_LEFT,
  PLOT_BOTTOM,
  SCALE_X,
  SCALE_Y,
} from "@/lib/graphConstants";
import type { MathPoint } from "@/lib/Types";

describe("graphTransform", () => {
  test("maps graph bounds to the correct screen edges", () => {
    const { sx, sy } = toScreen(MIN_X, MIN_Y);
    expect(sx).toBeCloseTo(PLOT_LEFT);
    expect(sy).toBeCloseTo(PLOT_BOTTOM);
  });

  test("increasing x moves right; increasing y moves upward on screen", () => {
    const a = toScreen(0, 0);
    const b = toScreen(1, 1);
    expect(b.sx - a.sx).toBeCloseTo(SCALE_X);
    expect(b.sy - a.sy).toBeCloseTo(-SCALE_Y);
  });

  test("transforms every mathematical point in order", () => {
    const points: MathPoint[] = [
      { x: -2, y: 4 },
      { x: 0, y: 0 },
      { x: 3, y: -1 },
    ];
    const result = pointsToScreen(points);
    expect(result).toHaveLength(3);

    points.forEach(({ x, y }, i) => {
      const expected = toScreen(x, y);
      expect(result[i]).toEqual({ x: expected.sx, y: expected.sy });
    });
  });

  test("does not mutate the input array or its objects", () => {
    const points: MathPoint[] = [
      { x: 1, y: 2 },
      { x: 3, y: 4 },
    ];
    const original = points.map((p) => ({ ...p }));
    const result = pointsToScreen(points);
    expect(points).toEqual(original);
    expect(result).not.toBe(points);
    expect(result[0]).not.toBe(points[0]);
  });

  test("handles an empty array", () => {
    expect(pointsToScreen([])).toEqual([]);
  });

  test("valuesToPoints retains its original x-spacing behavior", () => {
    expect(valuesToPoints([2, 4, 6], 0.5)).toEqual(
      pointsToScreen([
        { x: 0, y: 2 },
        { x: 0.5, y: 4 },
        { x: 1, y: 6 },
      ])
    );
  });

  test("valuesToPoints supports negative x spacing", () => {
    expect(valuesToPoints([1, 2], -2)).toEqual(
      pointsToScreen([
        { x: 0, y: 1 },
        { x: -2, y: 2 },
      ])
    );
  });
});
