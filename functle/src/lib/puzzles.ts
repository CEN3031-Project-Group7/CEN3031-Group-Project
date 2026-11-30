import { createClient } from "@/lib/supabase/server";
import { circleRowToObstacle, rectRowToObstacle } from "@/lib/obstacleRows";
import type { Obstacle, PuzzleData } from "@/lib/Types";

// The database switches puzzles at midnight UTC.
export function todayUTC(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

/**
 * Retrieves today's puzzle, or the latest previously released
 * puzzle if there is none for today.
 *
 * The date filter prevents admins from receiving future puzzles.
 */
export async function getTodaysPuzzle() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("puzzles")
    .select("id, puzzle_date, start_x, start_y, end_x, end_y")
    .lte("puzzle_date", todayUTC())
    .order("puzzle_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error(
      "[puzzles] failed to load today's puzzle:",
      error.message
    );
    return null;
  }
  return data;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Retrieves today's puzzle and its associated obstacles.
 *
 * Endpoints and obstacles use mathematical coordinates.
 * Screen transformations occur during rendering.
 */
export async function getTodaysPuzzleData():
  Promise<PuzzleData | null> {

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    console.warn("Supabase environment variables missing");
    return null;
  }

  // Reuse the existing daily puzzle selection logic.
  const puzzle = await getTodaysPuzzle();

  if (!puzzle) {
    return null;
  }

  const { start_x, start_y, end_x, end_y } = puzzle;

  // Validate endpoint coordinates.
  if (
    !isFiniteNumber(start_x) ||
    !isFiniteNumber(start_y) ||
    !isFiniteNumber(end_x) ||
    !isFiniteNumber(end_y)
  ) {
    console.error("Invalid puzzle endpoint coordinates");
    return null;
  }

  const supabase = await createClient();

  // Retrieve obstacles associated with the selected puzzle.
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

  if (circles.error || rects.error) {
    console.error(
      "Failed to load obstacles:",
      circles.error?.message ?? rects.error?.message
    );
    return null;
  }

  const obstacles: Obstacle[] = [
    ...(circles.data ?? []).map(circleRowToObstacle),
    ...(rects.data ?? []).map(rectRowToObstacle),
  ].filter(
    (obstacle): obstacle is Obstacle => obstacle !== null
  );

  return {
    id: puzzle.id,
    puzzleDate: puzzle.puzzle_date,
    startPoint: {
      x: start_x,
      y: start_y,
    },
    endPoint: {
      x: end_x,
      y: end_y,
    },
    obstacles,
  };
}
