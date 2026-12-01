"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { parsePuzzleForm } from "@/lib/puzzle-input";
import { todayUTC } from "@/lib/puzzles";

export type AdminState = { error?: string; message?: string } | undefined;

// creates a puzzle, or updates one if the form has an id
export async function savePuzzle(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const { supabase } = await requireAdmin();

  const input = parsePuzzleForm(formData);
  if (typeof input === "string") return { error: input };

  const rawId = String(formData.get("id") ?? "");
  const id = rawId ? Number(rawId) : undefined;
  if (id !== undefined && (!Number.isInteger(id) || id <= 0)) return { error: "Invalid puzzle." };

  // same rules as the db function, just to give a nicer message
  const today = todayUTC();
  if (id === undefined && input.puzzleDate < today) return { error: "That date already passed." };
  if (id !== undefined && input.puzzleDate <= today) {
    return { error: "Edited puzzles have to stay in the future." };
  }

  const { error } = await supabase.rpc("admin_save_puzzle", {
    p_puzzle_date: input.puzzleDate,
    p_start_x: input.startX,
    p_start_y: input.startY,
    p_end_x: input.endX,
    p_end_y: input.endY,
    p_circles: input.circles,
    p_id: id,
  });

  if (error) {
    // 23505 = unique violation, there's already one for that day
    if (error.code === "23505") return { error: `There's already a puzzle for ${input.puzzleDate}.` };
    console.error("[admin] save puzzle failed:", error.message);
    return { error: "Couldn't save the puzzle, try again." };
  }

  revalidatePath("/admin");
  if (id !== undefined) redirect("/admin");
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

export async function setUserRole(formData: FormData) {
  const { supabase } = await requireAdmin();

  const userId = String(formData.get("user_id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!userId || (role !== "user" && role !== "admin")) return;

  // the db function also blocks changing your own role
  const { error } = await supabase.rpc("set_user_role", { p_user_id: userId, p_role: role });
  if (error) console.error("[admin] set role failed:", error.message);

  revalidatePath("/admin/users");
}
