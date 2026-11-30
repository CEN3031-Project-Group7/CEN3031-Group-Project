import { createClient } from "@/lib/supabase/server";
import {
  circleRowToObstacle,
  rectRowToObstacle,
} from "@/lib/obstacleRows";

import type { Obstacle, PuzzleData } from "@/lib/Types";

/**
 * Retrieves the first puzzle and its associated obstacles.
 * Endpoints and obstacles use mathematical coordinates.
 * Screen transformations occur during rendering.
 */
export async function getFirstPuzzleData():
  Promise<PuzzleData | null> {

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    console.warn("Supabase environment variables missing");
    return null;
  }

  const supabase = await createClient();

  // Retrieve puzzle ID and endpoints
  const { data: puzzle, error: puzzleError } = await supabase
    .from("puzzles")
    .select("id, start_x, start_y, end_x, end_y")
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (puzzleError || !puzzle) {
    console.error(
      "Failed to load puzzle:",
      puzzleError?.message
    );
    return null;
  }

  const coordinates = [
    puzzle.start_x,
    puzzle.start_y,
    puzzle.end_x,
    puzzle.end_y,
  ];

  if (!coordinates.every(
    (value) => typeof value === "number" && Number.isFinite(value)
  )) {
    console.error("Invalid puzzle endpoint coordinates");
    return null;
  }

  // Retrieve obstacles associated with this puzzle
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
    startPoint: {
      x: puzzle.start_x,
      y: puzzle.start_y,
    },
    endPoint: {
      x: puzzle.end_x,
      y: puzzle.end_y,
    },
    obstacles,
  };
}
