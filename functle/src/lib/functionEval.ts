import { compile } from "mathjs";
import type { MathPoint } from "@/lib/Types";

export function generateGraphPoints(
  expression: string,
  xMin = -10,
  xMax = 50,
  step = 0.1
): MathPoint[] {
  if (!expression.trim()) {
    throw new Error("Expression cannot be empty");
  }

  if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || !Number.isFinite(step) ||
      step <= 0 || xMin >= xMax) {
  throw new Error("Invalid sampling range");
  }

  const compiled = compile(expression);
  const points: MathPoint[] = [];

  const sampleCount = Math.ceil((xMax - xMin) / step);
  const MAX_SAMPLES = 100_000;
  if (!Number.isFinite(sampleCount) || sampleCount + 1 > MAX_SAMPLES) {
    throw new Error("Sampling range exceeds maximum sample count");
  }

  for (let i = 0; i <= sampleCount; i++) {
    const x = i === sampleCount ? xMax : Math.min(xMin + i * step, xMax);

    let y: unknown;

    try {
      y = compiled.evaluate({ x });
    } catch {
      // Skip undefined points
      continue;
    }

    if (typeof y !== "number" || !Number.isFinite(y)) {
      continue;
    }

    points.push({ x, y });
  }

  return points;
}

/**
 * Generates adaptively sampled mathematical points for
 * path validation and numerical arc length calculation.
 *
 * Rejects undefined values and segments that fail to converge.
 */
export function generateContinuousPathPoints(
  expression: string,
  xMin: number,
  xMax: number,
  step = 0.01
): MathPoint[] {
  const MAX_DEPTH = 75;
  const MAX_EVALUATIONS = 100_000;
  const INTERPOLATION_TOLERANCE = 0.001;
  const LENGTH_TOLERANCE = 0.00001;

  const PROBE_FRACTIONS = [
    0.21132486540518713,
    0.5,
    0.7886751345948129,
  ] as const;
  if (!expression.trim()) {
    throw new Error("Expression cannot be empty");
  }

  if (
    !Number.isFinite(xMin) ||
    !Number.isFinite(xMax) ||
    !Number.isFinite(step) ||
    step <= 0 ||
    xMin >= xMax
  ) {
    throw new Error("Invalid sampling range");
  }

  const span = xMax - xMin;

  const sampleCount = Math.max(
    1,
    Math.ceil(span / step)
  );

  // Budget for each segment endpoint and its three interior probes.
  if (!Number.isFinite(sampleCount) || (PROBE_FRACTIONS.length + 1) * sampleCount + 1 >
      MAX_EVALUATIONS) {
    throw new Error("Sampling range exceeds maximum sample count");
  }

  const compiled = compile(expression);
  const points: MathPoint[] = [];

  let evaluationCount = 0;

  function evaluatePoint(x: number): MathPoint {
    evaluationCount++;

    if (evaluationCount > MAX_EVALUATIONS) {
      throw new Error(
        "Path exceeds maximum evaluation count"
      );
    }

    let y: unknown;

    try {
      y = compiled.evaluate({ x });
    } catch {
      throw new Error(
        "Function is undefined along the path"
      );
    }

    if (typeof y !== "number" || !Number.isFinite(y)) {
      throw new Error(
        "Function is undefined along the path"
      );
    }

    return { x, y };
  }

  function refineSegment(
    start: MathPoint,
    end: MathPoint,
    depth: number
  ): void {
    const width = end.x - start.x;

    // Evaluate multiple nonuniformly spaced interior points.
    const probes = PROBE_FRACTIONS.map((fraction) => {
      const x = start.x + width * fraction;

      // Prevent subdivision beyond floating-point precision.
      if (!(x > start.x && x < end.x)) {
        throw new Error(
          "Insufficient numerical sampling precision"
        );
      }
      return evaluatePoint(x);
    });

    const segmentPoints = [
      start,
      ...probes,
      end,
    ];

    for (let i = 1; i < segmentPoints.length; i++) {
      if (segmentPoints[i].x <= segmentPoints[i - 1].x) {
        throw new Error(
          "Insufficient numerical sampling precision"
        );
      }
    }

    let maxInterpolationError = 0;

    for (const point of probes) {
      const fraction = (point.x - start.x) / width;

      const estimatedY =
        (1 - fraction) * start.y +
        fraction * end.y;

      const error = Math.abs(point.y - estimatedY);

      maxInterpolationError = Math.max(
        maxInterpolationError,
        error
      );
    }

    const directLength = Math.hypot(
      end.x - start.x,
      end.y - start.y
    );

    let refinedLength = 0;

    for (let i = 1; i < segmentPoints.length; i++) {
      const previous = segmentPoints[i - 1];
      const current = segmentPoints[i];

      refinedLength += Math.hypot(
        current.x - previous.x,
        current.y - previous.y
      );
    }

    const lengthError = Math.abs(
      refinedLength - directLength
    );

    // Accept only if all interior samples are sufficiently
    // close to the linear approximation and length converges.
    if (
      Number.isFinite(refinedLength) &&
      maxInterpolationError <= INTERPOLATION_TOLERANCE &&
      lengthError <=
        LENGTH_TOLERANCE * Math.max(1, refinedLength)
    ) {
      points.push(...probes, end);
      return;
    }

    if (depth >= MAX_DEPTH) {
      throw new Error("Path approximation failed to converge");
    }
    const midpoint = probes[1];

    refineSegment(start, midpoint, depth + 1);
    refineSegment(midpoint, end, depth + 1);
  }

  let previous = evaluatePoint(xMin);
  points.push(previous);

  for (let i = 1; i <= sampleCount; i++) {
    const x =
      i === sampleCount
        ? xMax
        : xMin + span * (i / sampleCount);

    const current = evaluatePoint(x);

    refineSegment(previous, current, 0);

    previous = current;
  }

  return points;
}
