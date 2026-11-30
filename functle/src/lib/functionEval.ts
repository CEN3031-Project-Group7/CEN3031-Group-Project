// generates the array of points needed for pixi to graph
import { compile } from "mathjs";
import type { MathPoint } from "@/lib/Types";

export function generateGraphPoints(
  expression: string,
  xMin = -10, // graph goes from -10 to 50 by default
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

    // Graph only finite real-valued results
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
  const MAX_DEPTH = 12;
  const MAX_EVALUATIONS = 100_000;
  const MIDPOINT_TOLERANCE = 0.001;
  const LENGTH_TOLERANCE = 0.00001;

  // Validate expression.
  if (!expression.trim()) {
    throw new Error("Expression cannot be empty");
  }

  // Validate sampling range.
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

  // Each initial segment requires at least one midpoint.
  if (
    !Number.isFinite(sampleCount) ||
    2 * sampleCount + 1 > MAX_EVALUATIONS
  ) {
    throw new Error(
      "Sampling range exceeds maximum sample count"
    );
  }

  const compiled = compile(expression);
  const points: MathPoint[] = [];

  let evaluationCount = 0;

  // Evaluate a single mathematical point.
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

  // Recursively check and subdivide a segment.
  function refineSegment(
    start: MathPoint,
    end: MathPoint,
    depth: number
  ): void {
    const midX = start.x + (end.x - start.x) / 2;

    // Prevent subdivision beyond floating-point precision.
    if (!(midX > start.x && midX < end.x)) {
      throw new Error(
        "Insufficient numerical sampling precision"
      );
    }

    const midpoint = evaluatePoint(midX);

    // Estimate midpoint using linear interpolation.
    const estimatedY = start.y / 2 + end.y / 2;

    const midpointError = Math.abs(
      midpoint.y - estimatedY
    );

    // Length of original straight-line segment.
    const directLength = Math.hypot(
      end.x - start.x,
      end.y - start.y
    );

    // Length after splitting the segment.
    const refinedLength =
      Math.hypot(
        midpoint.x - start.x,
        midpoint.y - start.y
      ) +
      Math.hypot(
        end.x - midpoint.x,
        end.y - midpoint.y
      );

    const lengthError = Math.abs(
      refinedLength - directLength
    );

    // Accept the segment if both approximations converge.
    if (
      Number.isFinite(refinedLength) &&
      midpointError <= MIDPOINT_TOLERANCE &&
      lengthError <=
        LENGTH_TOLERANCE * Math.max(1, refinedLength)
    ) {
      points.push(midpoint, end);
      return;
    }

    // Reject segments that cannot be reliably resolved.
    if (depth >= MAX_DEPTH) {
      throw new Error(
        "Function may be discontinuous along the path"
      );
    }

    // Recursively refine both halves in ascending x order.
    refineSegment(start, midpoint, depth + 1);
    refineSegment(midpoint, end, depth + 1);
  }

  // Evaluate the exact starting point.
  let previous = evaluatePoint(xMin);
  points.push(previous);

  // Generate and refine the initial sampling segments.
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
