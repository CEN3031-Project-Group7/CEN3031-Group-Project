import type { Obstacle } from "./Types";

/** One row from public.obstacle_circles. */
export type CircleRow = {
  x: unknown;
  y: unknown;
  radius: unknown;
};

/** One row from public.obstacle_rects. */
export type RectRow = {
  x: unknown;
  y: unknown;
  width: unknown;
  height: unknown;
};

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : null;
}

/** Converts a database circle into a mathematical obstacle. */
export function circleRowToObstacle(
  row: CircleRow
): Obstacle | null {
  const x = asNumber(row.x);
  const y = asNumber(row.y);
  const radius = asNumber(row.radius);

  if (x === null || y === null || radius === null || radius <= 0) {
    return null;
  }

  return {
    shape: "circle",
    x,
    y,
    radius,
  };
}

/**
 * Converts a database rectangle into a mathematical obstacle.
 * Database x/y represents the bottom-left corner.
 * Obstacle x/y represents the center.
 */
export function rectRowToObstacle(
  row: RectRow
): Obstacle | null {
  const x = asNumber(row.x);
  const y = asNumber(row.y);
  const width = asNumber(row.width);
  const height = asNumber(row.height);

  if (
    x === null ||
    y === null ||
    width === null ||
    height === null ||
    width <= 0 ||
    height <= 0
  ) {
    return null;
  }

  return {
    shape: "rectangle",
    x: x + width / 2,
    y: y + height / 2,
    width,
    height,
  };
}
