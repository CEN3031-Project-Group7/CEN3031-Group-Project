import { SignOutButton } from "@/components/sign-out-button";
import { requireAdmin } from "@/lib/auth";
import { todayUTC } from "@/lib/puzzles";
import { deletePuzzle } from "./actions";
import { NewPuzzleForm } from "./new-puzzle-form";

// first day after today that doesn't have a puzzle yet
function nextFreeDate(taken: Set<string>, today: string) {
  const d = new Date(`${today}T00:00:00Z`);
  do {
    d.setUTCDate(d.getUTCDate() + 1);
  } while (taken.has(d.toISOString().slice(0, 10)));
  return d.toISOString().slice(0, 10);
}

export default async function AdminPage() {
  const { supabase, claims } = await requireAdmin();
  const today = todayUTC();

  // admins can see future puzzles too (rls)
  const { data: puzzles, error } = await supabase
    .from("puzzles")
    .select("id, puzzle_date, start_x, start_y, end_x, end_y, obstacle_circles(x, y, radius)")
    .order("puzzle_date", { ascending: false });

  if (error) console.error("[admin] failed to load puzzles:", error.message);

  const taken = new Set((puzzles ?? []).map((p) => p.puzzle_date));

  return (
    <main className="flex max-w-3xl flex-col gap-4 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl">Admin</h1>
        <SignOutButton />
      </div>
      <p>Signed in as {claims.email}</p>

      <h2 className="mt-6 text-xl">New puzzle</h2>
      <NewPuzzleForm defaultDate={nextFreeDate(taken, today)} />

      <h2 className="mt-6 text-xl">Puzzles</h2>
      {error && <p role="alert">Couldn&apos;t load the puzzles.</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-2">Date</th>
              <th className="p-2">Start</th>
              <th className="p-2">End</th>
              <th className="p-2">Circles (x, y, r)</th>
              <th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {(puzzles ?? []).map((p) => (
              <tr key={p.id} className="border-b align-top">
                <td className="p-2 whitespace-nowrap">
                  {p.puzzle_date}
                  {p.puzzle_date === today && <strong> (today)</strong>}
                </td>
                <td className="p-2">({p.start_x}, {p.start_y})</td>
                <td className="p-2">({p.end_x}, {p.end_y})</td>
                <td className="p-2 font-mono">
                  {p.obstacle_circles.map((c) => `(${c.x}, ${c.y}, ${c.radius})`).join(" ") || "-"}
                </td>
                <td className="p-2">
                  {/* past and today's puzzles stay, people already played them */}
                  {p.puzzle_date > today && (
                    <form action={deletePuzzle}>
                      <input type="hidden" name="id" value={p.id} />
                      <button type="submit" className="border px-2">
                        Delete
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
