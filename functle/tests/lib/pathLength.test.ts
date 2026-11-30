import { calculatePathLength } from "@/lib/pathLength";
import { generateGraphPoints } from "@/lib/functionEval";
import { pointsToScreen } from "@/lib/graphTransform";
import type { MathPoint } from "@/lib/Types";

describe("calculatePathLength", () => {
  test("returns the length of a horizontal segment", () => {
    const points: MathPoint[] = [
      { x: 0, y: 2 },
      { x: 5, y: 2 },
      { x: 10, y: 2 },
    ];
    expect(calculatePathLength(points, 0, 10)).toBeCloseTo(10);
  });

  test("calculates a diagonal segment using Euclidean distance", () => {
    const points: MathPoint[] = [
      { x: 0, y: 0 },
      { x: 3, y: 4 },
    ];
    expect(calculatePathLength(points, 0, 3)).toBeCloseTo(5);
  });

  test("sums multiple segments instead of measuring the direct distance", () => {
    const points: MathPoint[] = [
      { x: 0, y: 0 },
      { x: 3, y: 4 },
      { x: 6, y: 4 },
    ];
    // 5 + 3, not hypot(6, 4).
    expect(calculatePathLength(points, 0, 6)).toBeCloseTo(8);
  });

  test("includes only sampled points inside the requested x interval", () => {
    const points: MathPoint[] = [
      { x: 0, y: 0 },
      { x: 3, y: 4 },
      { x: 6, y: 4 },
      { x: 9, y: 8 },
    ];
    expect(calculatePathLength(points, 3, 6)).toBeCloseTo(3);
  });

  test("handles reversed x boundaries", () => {
    const points: MathPoint[] = [
      { x: 0, y: 0 },
      { x: 3, y: 4 },
      { x: 6, y: 4 },
    ];
    expect(calculatePathLength(points, 6, 0)).toBeCloseTo(8);
  });

  test("returns zero with no or only one included sample (current behavior)", () => {
    expect(calculatePathLength([], 0, 5)).toBe(0);
    expect(calculatePathLength([{ x: 1, y: 3 }], 0, 5)).toBe(0);
    expect(calculatePathLength([{ x: 1, y: 3 }, { x: 2, y: 4 }], 5, 8)).toBe(0);
  });

  test("approximates the known arc length of y = x^2 from 0 to 1", () => {
    // Integral sqrt(1 + 4x^2) dx, evaluated from 0 to 1.
    const exact = (Math.sqrt(5) / 2) + (Math.asinh(2) / 4);
    const points = generateGraphPoints("x^2", 0, 1, 0.001);
    expect(calculatePathLength(points, 0, 1)).toBeCloseTo(exact, 5);
  });

  test("measures graph units, not canvas pixels", () => {
    const mathPoints: MathPoint[] = [
      { x: 0, y: 0 },
      { x: 3, y: 4 },
    ];
    const screenPoints = pointsToScreen(mathPoints);

    expect(calculatePathLength(mathPoints, 0, 3)).toBeCloseTo(5);
    expect(screenPoints).not.toEqual(mathPoints);
  });

  test("does not mutate the provided points", () => {
    const points: MathPoint[] = [
      { x: 0, y: 0 },
      { x: 3, y: 4 },
    ];
    const original = points.map((point) => ({ ...point }));
    calculatePathLength(points, 0, 3);
    expect(points).toEqual(original);
  });

  // Desired behavior for future improvements; these should not run against
  // the existing implementation until it is updated.
  test.todo("includes exact fractional start/end coordinates not on the sample grid");
  test.todo("rejects nonfinite start/end coordinates");
  test.todo("rejects or separates discontinuous function branches");
  test.todo("distinguishes an invalid nonempty interval from a true zero-length path");
});
