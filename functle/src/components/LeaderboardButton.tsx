"use client";

import { loadLeaderboard } from "@/app/game/actions";
import type { LeaderboardRow } from "@/lib/leaderboard";
import { useRef, useState } from "react";

export default function LeaderboardButton({ puzzleId }: { puzzleId: number }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function openLeaderboard() {
    dialogRef.current?.showModal();
    setLoading(true);
    setError("");
    try {
      setRows(await loadLeaderboard(puzzleId));
    } catch {
      setError("Couldn't load the leaderboard.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label="Leaderboard"
        title="Leaderboard"
        onClick={() => {
          void openLeaderboard();
        }}
        className="flex size-9 items-center justify-center rounded border border-zinc-300 bg-white text-black hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5"
        >
          <path d="M8 3h8v6a4 4 0 0 1-8 0V3Z" />
          <path d="M8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 13v5m-4 3h8m-6-3h4v3h-4z" />
        </svg>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="leaderboard-title"
        className="fixed m-auto w-[calc(100%_-_3rem)] max-w-sm rounded border border-zinc-600 bg-black p-5 text-white backdrop:bg-black/70"
      >
        <div className="mb-4 flex items-center justify-between gap-4 rounded bg-white px-3 py-2 text-black">
          <h2 id="leaderboard-title" className="text-lg font-semibold">
            Leaderboard
          </h2>
          <form method="dialog">
            <button
              type="submit"
              aria-label="Close leaderboard"
              className="rounded bg-white px-2 py-1 text-xl text-black hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            >
              ×
            </button>
          </form>
        </div>

        {loading && <p role="status">Loading leaderboard…</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && rows.length === 0 && <p>No successful attempts yet.</p>}
        {!loading && !error && rows.length > 0 && <table className="w-full text-left text-sm">
          <thead className="text-white">
            <tr>
              <th scope="col" className="pb-2 pl-3 font-normal">Rank</th>
              <th scope="col" className="pb-2 font-normal">Player</th>
              <th scope="col" className="pb-2 pr-5 text-right font-normal">Score</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index} className="border-t border-white/30">
                <td className="py-3 pl-3">{row.rank}</td>
                <td className="py-3">{row.username}</td>
                <td className="py-3 pr-5 text-right">{row.distance.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>}
      </dialog>
    </>
  );
}
