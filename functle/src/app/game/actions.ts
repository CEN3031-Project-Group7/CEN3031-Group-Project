"use server";

import { getLeaderboard } from "@/lib/leaderboard";

export async function loadLeaderboard(puzzleId: number) {
  if (!Number.isInteger(puzzleId) || puzzleId <= 0) {
    throw new Error("Invalid puzzle.");
  }
  return getLeaderboard(puzzleId);
}
