import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { puzzleStats } from "@/lib/puzzle-stats";
import { todayUTC } from "@/lib/puzzles";
import { deletePuzzle } from "./actions";
import { AdminNav } from "./admin-nav";
import { PuzzleForm } from "./puzzle-form";

function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// first day after today that doesn't have a puzzle yet
function nextFreeDate(taken: Set<string>, today: string) {
  let d = addDays(today, 1);
  while (taken.has(d)) d = addDays(d, 1);
  return d;
}

const fmt = (n: number | null, digits = 1) => (n === null ? "-" : n.toFixed(digits));

export default async function AdminPage() {
  const { supabase, claims } = await requireAdmin();
  const today = todayUTC();

  // admins can see future puzzles and everyone's attempts (rls)
  const [{ data: puzzles, error }, { data: attempts }] = await Promise.all([
    supabase
      .from("puzzles")
      .select("id, puzzle_date, start_x, start_y, end_x, end_y, obstacle_circles(x, y, radius)")
      .order("puzzle_date", { ascending: false }),
    supabase.from("attempts").select("id, puzzle_id, user_id, success, distance, created_at"),
  ]);

  if (error) console.error("[admin] failed to load puzzles:", error.message);

  const taken = new Set((puzzles ?? []).map((p) => p.puzzle_date));
  const stats = puzzleStats(attempts ?? []);
  const freeDate = nextFreeDate(taken, today);

  // warn when the puzzles are about to run out, the game shows the last one if there's none
  const lastDate = puzzles?.[0]?.puzzle_date;
  const daysLeft = lastDate
    ? Math.round((Date.parse(lastDate) - Date.parse(today)) / 86_400_000)
    : -1;

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-6">
      <AdminNav email={claims.email} />

      {!taken.has(today) && (
        <p role="alert" className="border border-rose-400 p-2">
          There&apos;s no puzzle for today, the game is showing an older one.
        </p>
      )}
      {daysLeft >= 0 && daysLeft < 7 && (
        <p role="alert" className="border border-yellow-400 p-2">
          Puzzles run out after {lastDate}, add more soon.
        </p>
      )}
      {freeDate < (lastDate ?? "") && (
        <p className="text-sm opacity-70">Missing a puzzle on {freeDate}.</p>
      )}

      <h2 className="mt-4 text-xl">New puzzle</h2>
      <PuzzleForm
        initial={{ puzzleDate: freeDate, startX: "", startY: "", endX: "", endY: "", circles: "" }}
      />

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
              <th className="p-2">Players</th>
              <th className="p-2">Won</th>
              <th className="p-2">Best</th>
              <th className="p-2">Avg tries</th>
              <th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {(puzzles ?? []).map((p) => {
              const s = stats.get(p.id);
              return (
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
                  <td className="p-2">{s?.players ?? 0}</td>
                  <td className="p-2">{s?.winners ?? 0}</td>
                  <td className="p-2">{fmt(s?.bestDistance ?? null, 2)}</td>
                  <td className="p-2">{fmt(s?.avgTriesToWin ?? null)}</td>
                  <td className="p-2">
                    {/* past and today's puzzles stay, people already played them */}
                    {p.puzzle_date > today && (
                      <div className="flex gap-2">
                        <Link href={`/admin/puzzles/${p.id}`} className="border px-2">
                          Edit
                        </Link>
                        <form action={deletePuzzle}>
                          <input type="hidden" name="id" value={p.id} />
                          <button type="submit" className="border px-2">
                            Delete
                          </button>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
