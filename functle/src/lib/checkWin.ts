import { collisionDetection } from "@/lib/collision";
import type { MathPoint, Obstacle } from "@/lib/Types";

export type WinFailureReason = "collision" | "missed" | "invalid";

export type CheckWinResult =
  | { won: true; reason: "win" }
  | { won: false; reason: WinFailureReason };

function pointSegmentDistanceSq(
  point: MathPoint,
  start: MathPoint,
  end: MathPoint
): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSq = dx * dx + dy * dy;

  // Closest point on the segment to the target point.
  let t = 0;
  if (lengthSq > 0) {
    t = ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSq;
    t = Math.max(0, Math.min(1, t));
  }

  const closestX = start.x + t * dx;
  const closestY = start.y + t * dy;

  return (closestX - point.x) ** 2 + (closestY - point.y) ** 2;
}

function polylineIntersectsPoint(
  points: readonly MathPoint[],
  target: MathPoint,
  tolerance: number
): boolean {
  const toleranceSq = tolerance ** 2;

  for (let i = 1; i < points.length; i++) {
    if (pointSegmentDistanceSq(target, points[i - 1], points[i]) <= toleranceSq) {
      return true;
    }
  }

  return false;
}

/**
 * A function wins when its drawn polyline reaches the winning point and does
 * not touch any obstacle. A collision always loses, even when the winning
 * point is reached.
 */
export function checkWin(
  points: readonly MathPoint[],
  obstacles: readonly Obstacle[],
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
    !Number.isFinite(winningPoint.x) ||
    !Number.isFinite(winningPoint.y) ||
    !Number.isFinite(tolerance) ||
    tolerance < 0
  ) {
    return { won: false, reason: "invalid" };
  }

  if (!polylineIntersectsPoint(points, winningPoint, tolerance)) {
    return { won: false, reason: "missed" };
  }

  return { won: true, reason: "win" };
}
