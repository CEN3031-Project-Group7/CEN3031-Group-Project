import { createClient } from "@/lib/supabase/server";

// the db switches puzzles at midnight UTC, so we use the UTC date here too
export function todayUTC(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

// today's puzzle, or the latest one before it if there's none for today.
// the date filter matters for admins, rls lets them see future puzzles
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
    console.error("[puzzles] failed to load today's puzzle:", error.message);
    return null;
  }
  return data;
}
