import type {
  CircleObstacle,
  MathPoint,
  Obstacle,
  RectangleObstacle,
} from "@/lib/Types";

function segmentIntersectsCircle(
  start: MathPoint,
  end: MathPoint,
  obstacle: CircleObstacle
): boolean {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSq = dx * dx + dy * dy;

  // Closest point on the segment to the circle's center.
  let t = 0;
  if (lengthSq > 0) {
    t = ((obstacle.x - start.x) * dx + (obstacle.y - start.y) * dy) / lengthSq;
    t = Math.max(0, Math.min(1, t));
  }

  const closestX = start.x + t * dx;
  const closestY = start.y + t * dy;
  const distanceSq =
    (closestX - obstacle.x) ** 2 + (closestY - obstacle.y) ** 2;

  return distanceSq <= obstacle.radius ** 2;
}

function segmentIntersectsRect(
  start: MathPoint,
  end: MathPoint,
  obstacle: RectangleObstacle
): boolean {
  const left = obstacle.x - obstacle.width / 2;
  const right = obstacle.x + obstacle.width / 2;
  const top = obstacle.y - obstacle.height / 2;
  const bottom = obstacle.y + obstacle.height / 2;

  // Liang-Barsky clip of the segment against the rectangle's four edges.
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const p = [-dx, dx, -dy, dy];
  const q = [
    start.x - left,
    right - start.x,
    start.y - top,
    bottom - start.y,
  ];

  let t0 = 0;
  let t1 = 1;

  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return false;
      continue;
    }

    const t = q[i] / p[i];
    if (p[i] < 0) {
      t0 = Math.max(t0, t);
    } else {
      t1 = Math.min(t1, t);
    }

    if (t0 > t1) return false;
  }

  return true;
}

/**
 * Returns true if any segment of the plotted function touches or crosses an
 * obstacle. Points and obstacles use graph coordinates.
 */
export function collisionDetection(
  points: readonly MathPoint[],
  obstacles: readonly Obstacle[]
): boolean {
  if (points.length < 2 || obstacles.length === 0) return false;

  for (let i = 1; i < points.length; i++) {
    const start = points[i - 1];
    const end = points[i];

    for (const obstacle of obstacles) {
      const intersects =
        obstacle.shape === "circle"
          ? segmentIntersectsCircle(start, end, obstacle)
          : segmentIntersectsRect(start, end, obstacle);

      if (intersects) return true;
    }
  }

  return false;
}
