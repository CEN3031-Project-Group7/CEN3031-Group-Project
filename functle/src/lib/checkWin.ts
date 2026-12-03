import { collisionDetection } from "@/lib/collision";
import type { MathPoint, Obstacle } from "@/lib/Types";

export type WinFailureReason = "collision" | "missed" | "invalid";

export type CheckWinResult =
  | { won: true; reason: "win" }
  | { won: false; reason: WinFailureReason };

/**
 * Returns the function's y value at x, interpolating between the two samples
 * that bracket x. Returns null when x is outside the sampled range or falls
 * in a vertical gap.
 */
function valueAtX(points: readonly MathPoint[], x: number): number | null {
  for (let i = 1; i < points.length; i++) {
    const start = points[i - 1];
    const end = points[i];

    if (x < start.x || x > end.x) continue;
    if (end.x === start.x) continue;

    const t = (x - start.x) / (end.x - start.x);
    return start.y + t * (end.y - start.y);
  }

  return null;
}

/**
 * A function wins when it reaches both the start and winning points within
 * tolerance and does not touch any obstacle. A collision always loses, even
 * when the winning point is reached.
 *
 * Start and end points cannot share an x value because y = f(x) cannot pass
 * through two different points at the same x.
 */
export function checkWin(
  points: readonly MathPoint[],
  obstacles: readonly Obstacle[],
  startPoint: MathPoint,
  winningPoint: MathPoint,
  tolerance = 1
): CheckWinResult {
  if (points.length < 2) {
    return { won: false, reason: "invalid" };
  }

  if (collisionDetection(points, obstacles)) {
    return { won: false, reason: "collision" };
  }

  if (
    !Number.isFinite(startPoint.x) ||
    !Number.isFinite(startPoint.y) ||
    !Number.isFinite(winningPoint.x) ||
    !Number.isFinite(winningPoint.y) ||
    !Number.isFinite(tolerance) ||
    tolerance < 0
  ) {
    return { won: false, reason: "invalid" };
  }

  if (startPoint.x === winningPoint.x) {
    return { won: false, reason: "invalid" };
  }

  const yAtStart = valueAtX(points, startPoint.x);

  if (yAtStart === null || Math.abs(yAtStart - startPoint.y) > tolerance) {
    return { won: false, reason: "missed" };
  }

  const yAtWinningPoint = valueAtX(points, winningPoint.x);

  if (
    yAtWinningPoint === null ||
    Math.abs(yAtWinningPoint - winningPoint.y) > tolerance
  ) {
    return { won: false, reason: "missed" };
  }

  return { won: true, reason: "win" };
}
