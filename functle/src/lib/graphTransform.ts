import type { MathPoint, ScreenPoint } from "@/lib/Types";
import {
  MIN_X,
  MIN_Y,
  PLOT_BOTTOM,
  PLOT_LEFT,
  SCALE_X,
  SCALE_Y,
} from "./graphConstants.ts";

/** Maps graph coordinates to canvas pixels. */
export function toScreen(x: number, y: number) {
  return {
    sx: PLOT_LEFT + (x - MIN_X) * SCALE_X,
    sy: PLOT_BOTTOM - (y - MIN_Y) * SCALE_Y,
  };
}


/**
 * Converts an array of function values into canvas pixel points on the game
 * graph.
 */
export function valuesToPoints(
  values: readonly number[],
  xDelta: number
): ScreenPoint[] {
  // Multiply rather than accumulate so floating-point error does not drift.
  // Force the first point to x = 0 (avoids -0 when xDelta is negative).
  return values.map((y, index) => {
    const { sx, sy } = toScreen(index === 0 ? 0 : index * xDelta, y);
    return { x: sx, y: sy };
  });
}

/** Converts mathematical graph points to canvas pixels. */
export function pointsToScreen(
  points: MathPoint[]
): ScreenPoint[] {
  return points.map(({ x, y }) => {
    const { sx, sy } = toScreen(x, y);

    return { x: sx, y: sy };
  });
}