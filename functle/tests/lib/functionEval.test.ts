import { generateGraphPoints } from "@/lib/functionEval";

describe("generateGraphPoints", () => {
  test.each([NaN, Infinity, -Infinity])(
    "rejects nonfinite minimum boundary %p",
    (xMin) => {
      expect(() =>
        generateGraphPoints("x", xMin, 10, 0.1)
      ).toThrow("Invalid sampling range");
    }
  );

  test.each([NaN, Infinity, -Infinity])(
    "rejects nonfinite maximum boundary %p",
    (xMax) => {
      expect(() =>
        generateGraphPoints("x", -10, xMax, 0.1)
      ).toThrow("Invalid sampling range");
    }
  );

  test("rejects excessive sample counts", () => {
    expect(() =>
      generateGraphPoints("x", 0, 10, 0.00000001)
    ).toThrow("Sampling range exceeds maximum sample count");
  });

  test("rejects sample counts that overflow", () => {
    expect(() =>
      generateGraphPoints("x", 0, 10, Number.MIN_VALUE)
    ).toThrow("Sampling range exceeds maximum sample count");
  });
  test("generates mathematical points for a quadratic function", () => {
    const points = generateGraphPoints("x^2", -2, 2, 1);

    expect(points).toEqual([
      { x: -2, y: 4 },
      { x: -1, y: 1 },
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 4 },
    ]);
  });

  test("generates mathematical points for a linear function", () => {
    expect(generateGraphPoints("2*x + 1", 0, 2, 1)).toEqual([
      { x: 0, y: 1 },
      { x: 1, y: 3 },
      { x: 2, y: 5 },
    ]);
  });

  test("evaluates trigonometric functions", () => {
    const points = generateGraphPoints("sin(x)", 0, Math.PI, Math.PI / 2);

    expect(points).toHaveLength(3);
    expect(points[1].x).toBeCloseTo(Math.PI / 2);
    expect(points[1].y).toBeCloseTo(1);
    expect(points[2].y).toBeCloseTo(0);
  });

  test("supports constant functions", () => {
    const points = generateGraphPoints("5", 0, 2, 1);
    expect(points).toEqual([
      { x: 0, y: 5 },
      { x: 1, y: 5 },
      { x: 2, y: 5 },
    ]);
  });

  test("skips undefined or complex results", () => {
    const points = generateGraphPoints("sqrt(x)", -2, 2, 1);
    expect(points).toHaveLength(3);
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points[1]).toEqual({ x: 1, y: 1 });
    expect(points[2].x).toBe(2);
    expect(points[2].y).toBeCloseTo(Math.sqrt(2));
  });

  test("skips non-finite results", () => {
    // Only -1 and 1 are valid for sampling 1/x at step 1.
    expect(generateGraphPoints("1/x", -1, 1, 1)).toEqual([
      { x: -1, y: -1 },
      { x: 1, y: 1 },
    ]);
  });

  test("rejects invalid mathematical syntax", () => {
    expect(() => generateGraphPoints("x +")).toThrow();
  });

  test("rejects empty expressions", () => {
    expect(() => generateGraphPoints("")).toThrow("Expression cannot be empty");
  });

  test("rejects whitespace-only expressions", () => {
    expect(() => generateGraphPoints("   ")).toThrow("Expression cannot be empty");
  });

  test("rejects invalid sampling intervals", () => {
    expect(() => generateGraphPoints("x^2", -10, 10, 0)).toThrow("Invalid sampling range");
    expect(() => generateGraphPoints("x^2", -10, 10, -1)).toThrow("Invalid sampling range");
    expect(() => generateGraphPoints("x^2", -10, 10, NaN)).toThrow("Invalid sampling range");
    expect(() => generateGraphPoints("x^2", -10, 10, Infinity)).toThrow("Invalid sampling range");
  });

  test("rejects reversed or equal sampling bounds", () => {
    expect(() => generateGraphPoints("x^2", 10, -10, 1)).toThrow("Invalid sampling range");
    expect(() => generateGraphPoints("x^2", 2, 2, 1)).toThrow("Invalid sampling range");
  });

  test("includes the exact end point when the step does not divide the interval", () => {
    const points = generateGraphPoints("x", 0, 1, 0.3);
    expect(points).toHaveLength(5);
    expect(points.at(-1)?.x).toBe(1);
    expect(points.at(-1)?.y).toBe(1);
  });

  test("does not duplicate the endpoint for an evenly divisible step", () => {
    const points = generateGraphPoints("x", 0, 1, 0.25);
    expect(points).toHaveLength(5);
    expect(points.filter((point) => point.x === 1)).toHaveLength(1);
  });

  test("uses the default graph range", () => {
    const points = generateGraphPoints("x");
    expect(points).toHaveLength(601);
    expect(points[0]).toEqual({ x: -10, y: -10 });
    expect(points.at(-1)).toEqual({ x: 50, y: 50 });
  });

  test("includes the exact endpoint despite floating-point rounding", () => {
  const points = generateGraphPoints("x", 0.01, 0.07, 0.01);

  expect(points[0].x).toBe(0.01);
  expect(points.at(-1)?.x).toBe(0.07);
  expect(points.at(-1)?.y).toBe(0.07);
});

  // This needs segment tracking, not simply filtering nonfinite samples.
  test.todo("marks or rejects a path that crosses a discontinuity");
});
