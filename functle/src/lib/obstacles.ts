import { createClient } from "@/lib/supabase/server";
import {
  circleRowToObstacle,
  rectRowToObstacle,
} from "@/lib/obstacleRows";
import { getTodaysPuzzle } from "@/lib/puzzles";
import type { Obstacle } from "@/lib/Types";

/**
 * Loads the obstacles for today's puzzle (or the latest released one if
 * there's none for today). Returns canvas-pixel obstacles ready for GameGraph.
 *
 * Row-level security limits reads to released puzzles and their obstacles.
 */
export async function getObstaclesForTodaysPuzzle(): Promise<Obstacle[]> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    console.warn(
      "[obstacles] NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are not set; drawing no obstacles."
    );
    return [];
  }

  const supabase = await createClient();

  const puzzle = await getTodaysPuzzle();
  if (!puzzle) return [];

  const [circles, rects] = await Promise.all([
    supabase
      .from("obstacle_circles")
      .select("x, y, radius")
      .eq("puzzle_id", puzzle.id),
    supabase
      .from("obstacle_rects")
      .select("x, y, width, height")
      .eq("puzzle_id", puzzle.id),
  ]);

  if (circles.error) {
    console.error(
      "[obstacles] failed to load circle obstacles:",
      circles.error.message
    );
  }
  if (rects.error) {
    console.error(
      "[obstacles] failed to load rectangle obstacles:",
      rects.error.message
    );
  }

  return [
    ...(circles.data ?? []).map(circleRowToObstacle),
    ...(rects.data ?? []).map(rectRowToObstacle),
  ].filter((obstacle): obstacle is Obstacle => obstacle !== null);
}
