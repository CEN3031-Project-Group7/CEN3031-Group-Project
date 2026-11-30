"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { parsePuzzleForm } from "@/lib/puzzle-input";
import { todayUTC } from "@/lib/puzzles";

export type AdminState = { error?: string; message?: string } | undefined;

export async function createPuzzle(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const { supabase } = await requireAdmin();

  const input = parsePuzzleForm(formData);
  if (typeof input === "string") return { error: input };

  const { data: puzzle, error } = await supabase
    .from("puzzles")
    .insert({
      puzzle_date: input.puzzleDate,
      start_x: input.startX,
      start_y: input.startY,
      end_x: input.endX,
      end_y: input.endY,
    })
    .select("id")
    .single();

  if (error) {
    // 23505 = unique violation, there's already one for that day
    if (error.code === "23505") return { error: `There's already a puzzle for ${input.puzzleDate}.` };
    console.error("[admin] create puzzle failed:", error.message);
    return { error: "Couldn't create the puzzle, try again." };
  }

  if (input.circles.length > 0) {
    const { error: circlesError } = await supabase
      .from("obstacle_circles")
      .insert(input.circles.map((c) => ({ ...c, puzzle_id: puzzle.id })));

    if (circlesError) {
      // dont leave a puzzle with missing obstacles
      await supabase.from("puzzles").delete().eq("id", puzzle.id);
      console.error("[admin] create circles failed:", circlesError.message);
      return { error: "Couldn't save the circles, nothing was created." };
    }
  }

  revalidatePath("/admin");
  return { message: `Puzzle for ${input.puzzleDate} created.` };
}

export async function deletePuzzle(formData: FormData) {
  const { supabase } = await requireAdmin();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;

  // only future ones, deleting a past puzzle would also delete everyone's attempts
  const { error } = await supabase
    .from("puzzles")
    .delete()
    .eq("id", id)
    .gt("puzzle_date", todayUTC());

  if (error) console.error("[admin] delete puzzle failed:", error.message);

  revalidatePath("/admin");
}
