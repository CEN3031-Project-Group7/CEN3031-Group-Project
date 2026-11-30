import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { todayUTC } from "@/lib/puzzles";
import { AdminNav } from "../../admin-nav";
import { PuzzleForm } from "../../puzzle-form";

export default async function EditPuzzlePage({ params }: PageProps<"/admin/puzzles/[id]">) {
  const { supabase, claims } = await requireAdmin();
  const { id } = await params;

  const puzzleId = Number(id);
  if (!Number.isInteger(puzzleId) || puzzleId <= 0) notFound();

  const { data: puzzle } = await supabase
    .from("puzzles")
    .select("id, puzzle_date, start_x, start_y, end_x, end_y, obstacle_circles(x, y, radius)")
    .eq("id", puzzleId)
    .maybeSingle();

  if (!puzzle) notFound();

  const released = puzzle.puzzle_date <= todayUTC();

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-6">
      <AdminNav email={claims.email} />
      <h2 className="mt-4 text-xl">Edit puzzle for {puzzle.puzzle_date}</h2>

      {released ? (
        <p>This puzzle is already out, people played it so it can&apos;t be changed.</p>
      ) : (
        <PuzzleForm
          initial={{
            id: puzzle.id,
            puzzleDate: puzzle.puzzle_date,
            startX: String(puzzle.start_x),
            startY: String(puzzle.start_y),
            endX: String(puzzle.end_x),
            endY: String(puzzle.end_y),
            circles: puzzle.obstacle_circles.map((c) => `${c.x}, ${c.y}, ${c.radius}`).join("\n"),
          }}
        />
      )}
    </main>
  );
}
