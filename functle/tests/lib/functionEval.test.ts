import {
  generateGraphPoints,
  generateContinuousPathPoints,
} from "@/lib/functionEval";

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

  // Visualization still returns a flat list; segment tracking is a separate feature.
  test.todo("preserves graph segment breaks across discontinuities");
});

describe("generateContinuousPathPoints", () => {
  // A discontinuous path can be rejected by any of these numerical safeguards.
  const pathRejectionError =
    /^(?:Function is undefined along the path|Path approximation failed to converge|Path exceeds maximum evaluation count|Insufficient numerical sampling precision)$/;

  test.each([
    { expression: "x", xMin: 0, xMax: 10 },
    { expression: "5", xMin: -1, xMax: 1 },
    { expression: "x^2", xMin: 0, xMax: 10 },
    { expression: "1000*x", xMin: 0, xMax: 1 },
    { expression: "sin(x)", xMin: 0, xMax: 10 },
    { expression: "sqrt(x)", xMin: 0, xMax: 10 },
    { expression: "abs(x)", xMin: -1, xMax: 1 },
    // The pole at -1 lies outside the scoring interval.
    { expression: "1/(x+1)", xMin: 0, xMax: 1 },
  ])("accepts $expression on [$xMin, $xMax]", ({ expression, xMin, xMax }) => {
    const points = generateContinuousPathPoints(expression, xMin, xMax);

    expect(points.length).toBeGreaterThanOrEqual(2);
    expect(points[0].x).toBe(xMin);
    expect(points.at(-1)?.x).toBe(xMax);
    expect(points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)))
      .toBe(true);
  });

  test.each([2, 3, 4, 5, 6, 7, 8])(
    "accepts x^(1/%i) with a vertical tangent at the starting endpoint",
    (degree) => {
      const points = generateContinuousPathPoints(`x^(1/${degree})`, 0, 1);

      expect(points[0]).toEqual({ x: 0, y: 0 });
      expect(points.at(-1)).toEqual({ x: 1, y: 1 });
      expect(points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)))
        .toBe(true);

      for (let i = 1; i < points.length; i++) {
        expect(points[i].x).toBeGreaterThan(points[i - 1].x);
        expect(points[i].y).toBeGreaterThanOrEqual(points[i - 1].y);
        expect(points[i].y).toBeCloseTo(points[i].x ** (1 / degree), 10);
      }
    }
  );

  test.each([3, 5])(
    "accepts (1-x)^(1/%i) with a vertical tangent at the ending endpoint",
    (degree) => {
      const points = generateContinuousPathPoints(`(1-x)^(1/${degree})`, 0, 1);

      expect(points[0]).toEqual({ x: 0, y: 1 });
      expect(points.at(-1)).toEqual({ x: 1, y: 0 });
      expect(points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)))
        .toBe(true);

      for (let i = 1; i < points.length; i++) {
        expect(points[i].x).toBeGreaterThan(points[i - 1].x);
        expect(points[i].y).toBeLessThanOrEqual(points[i - 1].y);
      }
    }
  );

  test("reports nonconvergence when a continuous path exceeds the current depth limit", () => {
    // This function is continuous, but the current numerical tolerance and
    // depth budget cannot resolve its vertical tangent. This tests the
    // existing safeguard, not a mathematical discontinuity.
    expect(() =>
      generateContinuousPathPoints("x^(1/10)", 0, 1)
    ).toThrow("Path approximation failed to converge");
  });

  test("rejects a singularity at the starting endpoint", () => {
    expect(() =>
      generateContinuousPathPoints("1/x", 0, 1)
    ).toThrow("Function is undefined along the path");
  });

  test("rejects a singularity at the ending endpoint", () => {
    expect(() =>
      generateContinuousPathPoints("1/(x-0.01)", 0, 0.01)
    ).toThrow("Function is undefined along the path");
  });

  test("rejects an interior singularity at an initial sample", () => {
    expect(() =>
      generateContinuousPathPoints("1/x", -1, 1)
    ).toThrow(pathRejectionError);
  });

  test("rejects the reported singularity missed by all fixed-step samples", () => {
    const expression = "1/(x-0.005)";
    const fixedPoints = generateGraphPoints(expression, 0, 1, 0.01);

    // The previous sample-count check would have accepted this path.
    expect(fixedPoints).toHaveLength(101);
    expect(fixedPoints.every(({ y }) => Number.isFinite(y))).toBe(true);

    expect(() =>
      generateContinuousPathPoints(expression, 0, 1)
    ).toThrow("Function is undefined along the path");
  });

  test("rejects an off-midpoint singularity that requires refinement", () => {
    const expression = "1/(x-0.0051)";

    expect(generateGraphPoints(expression, 0, 1, 0.005)).toHaveLength(201);

    expect(() =>
      generateContinuousPathPoints(expression, 0, 1)
    ).toThrow(pathRejectionError);
  });

  test("rejects a jump discontinuity with finite values", () => {
    const expression = "floor(x-0.123)";
    expect(generateGraphPoints(expression, 0, 1, 0.01)).toHaveLength(101);

    expect(() =>
      generateContinuousPathPoints(expression, 0, 1)
    ).toThrow(pathRejectionError);
  });

  test("rejects a tangent asymptote between samples", () => {
    expect(() =>
      generateContinuousPathPoints("tan(x)", 0, 3)
    ).toThrow(pathRejectionError);
  });

  test("rejects complex-valued portions of the path", () => {
    expect(() =>
      generateContinuousPathPoints("sqrt(x)", -1, 1)
    ).toThrow("Function is undefined along the path");
  });

  test("rejects expressions that cannot be evaluated", () => {
    expect(() =>
      generateContinuousPathPoints("unknownVariable + x", 0, 1)
    ).toThrow("Function is undefined along the path");
  });

  test("rejects invalid syntax", () => {
    expect(() => generateContinuousPathPoints("x +", 0, 1)).toThrow();
  });

  test.each(["", "   "])("rejects empty expression %p", (expression) => {
    expect(() =>
      generateContinuousPathPoints(expression, 0, 1)
    ).toThrow("Expression cannot be empty");
  });

  test("preserves exact fractional endpoints and strictly increasing x values", () => {
    const points = generateContinuousPathPoints("x^2", 0.125, 0.378);

    expect(points[0]).toEqual({ x: 0.125, y: 0.125 ** 2 });
    expect(points.at(-1)?.x).toBe(0.378);
    expect(points.at(-1)?.y).toBeCloseTo(0.378 ** 2);

    for (let i = 1; i < points.length; i++) {
      expect(points[i].x).toBeGreaterThan(points[i - 1].x);
    }
  });

  test("subdivides curved segments beyond the initial interior probes", () => {
    // One initial segment: its endpoints and three interior probes are
    // insufficient to approximate this parabola to the configured tolerances.
    const points = generateContinuousPathPoints("x^2", 0, 1, 1);

    expect(points.length).toBeGreaterThan(5);
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points.at(-1)).toEqual({ x: 1, y: 1 });

    for (let i = 1; i < points.length; i++) {
      expect(points[i].x).toBeGreaterThan(points[i - 1].x);
      expect(points[i].y).toBeCloseTo(points[i].x ** 2);
    }
  });

  test.each([0, -1, NaN, Infinity, -Infinity])(
    "rejects invalid step size %p",
    (step) => {
      expect(() =>
        generateContinuousPathPoints("x", 0, 1, step)
      ).toThrow("Invalid sampling range");
    }
  );

  test.each([NaN, Infinity, -Infinity])(
    "rejects nonfinite boundaries %p",
    (boundary) => {
      expect(() =>
        generateContinuousPathPoints("x", boundary, 1)
      ).toThrow("Invalid sampling range");
      expect(() =>
        generateContinuousPathPoints("x", 0, boundary)
      ).toThrow("Invalid sampling range");
    }
  );

  test("rejects reversed or equal bounds", () => {
    expect(() =>
      generateContinuousPathPoints("x", 1, 0)
    ).toThrow("Invalid sampling range");
    expect(() =>
      generateContinuousPathPoints("x", 1, 1)
    ).toThrow("Invalid sampling range");
  });

  test("detects oscillations hidden between midpoint samples", () => {
    const points = generateContinuousPathPoints("sin(200*pi*x)", 0, 1);

    const maxY = points.reduce((max, point) => Math.max(max, point.y), -Infinity);
    const minY = points.reduce((min, point) => Math.min(min, point.y), Infinity);

    expect(maxY).toBeGreaterThan(0.99);
    expect(minY).toBeLessThan(-0.99);

    // 100 initial segments with three interior probes give 401 points.
    expect(points.length).toBeGreaterThan(401);
  });

  test("rejects excessive initial sample counts", () => {
    expect(() =>
      generateContinuousPathPoints("x", 0, 100_000, 0.001)
    ).toThrow("Sampling range exceeds maximum sample count");
  });

  test("rejects overflowing initial sample counts", () => {
    expect(() =>
      generateContinuousPathPoints("x", 0, 1, Number.MIN_VALUE)
    ).toThrow("Sampling range exceeds maximum sample count");
  });
});
