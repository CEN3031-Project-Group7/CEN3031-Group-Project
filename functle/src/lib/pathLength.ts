import type { MathPoint } from "@/lib/Types";
/** Sum segment lengths in graph units within the requested x interval. */
export function calculatePathLength(
  points: MathPoint[],
  startX: number,
  endX: number
): number {
  const pathPoints = points.filter(
    (point) =>
      point.x >= Math.min(startX, endX) &&
      point.x <= Math.max(startX, endX)
  );

  if (pathPoints.length < 2) {
    return 0;
  }

  let length = 0;

  for (let i = 1; i < pathPoints.length; i++) {
    length += Math.hypot(
      pathPoints[i].x - pathPoints[i - 1].x,
      pathPoints[i].y - pathPoints[i - 1].y
    );
  }

  return length;
}
