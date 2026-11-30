import { calculatePathLength } from "@/lib/pathLength";
import {
  generateGraphPoints,
  generateContinuousPathPoints,
} from "@/lib/functionEval";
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

  test("does not underestimate the reported oscillating curve", () => {
    const points = generateContinuousPathPoints(
      "sin(200*pi*x)",
      0,
      1
    );

    const distance = calculatePathLength(points, 0, 1);

    expect(distance).toBeCloseTo(400, 1);
  });

  test.each([
    { frequency: 200, endX: 1, expected: 400 },
    { frequency: 400, endX: 0.25, expected: 200 },
    { frequency: 600, endX: 0.1, expected: 120 },
  ])(
    "accurately measures sin($frequency*pi*x) over [0, $endX]",
    ({ frequency, endX, expected }) => {
      const points = generateContinuousPathPoints(
        `sin(${frequency}*pi*x)`,
        0,
        endX
      );

      const distance = calculatePathLength(
        points,
        0,
        endX
      );

      expect(distance).toBeCloseTo(expected, 1);
    }
  );

  test("does not reject a normal low-frequency sine function", () => {
    const points = generateContinuousPathPoints(
      "sin(x)",
      0,
      2 * Math.PI
    );

    const distance = calculatePathLength(
      points,
      0,
      2 * Math.PI
    );

    expect(distance).toBeCloseTo(7.6404, 3);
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
  test.todo("interpolates missing fractional boundaries when given pre-sampled points");
  test.todo("rejects nonfinite start/end coordinates");
  // Discontinuity rejection is tested in functionEval and Game integration.\n  // This function only receives points, not the original expression.
  test.todo("distinguishes an invalid nonempty interval from a true zero-length path");
});

describe("calculatePathLength with adaptive path samples", () => {
  test("calculates the exact length of a steep continuous line", () => {
    const points = generateContinuousPathPoints("1000*x", 0, 1);

    expect(calculatePathLength(points, 0, 1)).toBeCloseTo(Math.hypot(1, 1000), 5);
  });

  test("accurately approximates the arc length of a parabola", () => {
    const points = generateContinuousPathPoints("x^2", 0, 1);
    const exact = Math.sqrt(5) / 2 + Math.asinh(2) / 4;

    expect(calculatePathLength(points, 0, 1)).toBeCloseTo(exact, 4);
  });

  test("measures the length of a path with a continuous corner", () => {
    const points = generateContinuousPathPoints("abs(x)", -1, 1);

    expect(calculatePathLength(points, -1, 1)).toBeCloseTo(2 * Math.SQRT2);
  });

  test("includes exact fractional endpoints supplied by the sampler", () => {
    const startX = 0.125;
    const endX = 0.378;
    const points = generateContinuousPathPoints("x", startX, endX);

    expect(calculatePathLength(points, startX, endX))
      .toBeCloseTo((endX - startX) * Math.SQRT2, 8);
  });

  test("accepts adaptive samples with reversed requested boundaries", () => {
    const points = generateContinuousPathPoints("2*x+1", 0, 2);

    expect(calculatePathLength(points, 2, 0)).toBeCloseTo(2 * Math.sqrt(5));
  });
});
