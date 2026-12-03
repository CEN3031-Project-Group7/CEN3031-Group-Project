"use client";

import { useState } from "react";

import { saveAttempt } from "@/lib/attempts";
import LeaderboardButton from "@/components/LeaderboardButton";
import HowToPlayButton from "@/components/HowToPlayButton";
import FunctionHistory, { type HistoryEntry } from "@/components/FunctionHistory";
import WinDialog from "@/components/WinDialog";
import FunctionInput from "@/components/FunctionInput";
import GameGraphLoader from "@/components/GameGraphLoader";
import type { MathPoint, Obstacle } from "@/lib/Types";
import { checkWin, type WinFailureReason } from "@/lib/checkWin";
import { generateGraphPoints, generateContinuousPathPoints } from "@/lib/functionEval";
import { calculatePathLength } from "@/lib/pathLength";

interface GameProps {
  puzzleId: number;
  puzzleDate: string;
  obstacles: Obstacle[];
  startPoint: MathPoint;
  endPoint: MathPoint;
}

export default function Game({ puzzleId, puzzleDate, obstacles, startPoint, endPoint }: GameProps) {
  const [points, setPoints] = useState<MathPoint[]>([]);
  const [winResult, setWinResult] = useState<{ expression: string; distance: number } | null>(null);
  const [loss, setLoss] = useState<{ reason: WinFailureReason } | null>(null);
  const [saveError, setSaveError] = useState("");
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  async function handleFunctionSubmit(expression: string) {
    const trimmedExpression = expression.trim();
    if (!trimmedExpression) return;

    const alreadySubmitted = history.some(
      (entry) => entry.expression === trimmedExpression
    );

    setSaveError("");

    let valid = false;
    let distance: number | null = null;
    let failure: WinFailureReason | null = null;

    try {
      if (!Number.isFinite(endPoint.x) || !Number.isFinite(endPoint.y)) {
        throw new Error("Invalid winning point");
      }

      const mathPoints = generateGraphPoints(trimmedExpression);

      if (mathPoints.length < 2) {
        throw new Error("Function has insufficient valid points");
      }

      setPoints(mathPoints);
      valid = true;

      const result = checkWin(mathPoints, obstacles, startPoint, endPoint);

      if (!result.won) {
        failure = result.reason;
      } else {
        // Score the path between the start and winning points.
        const left = startPoint.x < endPoint.x ? startPoint : endPoint;
        const right = startPoint.x < endPoint.x ? endPoint : startPoint;

        const pathPoints = generateContinuousPathPoints(
          trimmedExpression,
          left.x,
          right.x
        );
        const pathDistance = calculatePathLength(pathPoints, left.x, right.x);

        if (!Number.isFinite(pathDistance) || pathDistance <= 0) {
          throw new Error("Invalid path distance");
        }

        distance = pathDistance;
      }
    } catch {
      failure = "invalid";
      distance = null;
    }

    const won = failure === null && distance !== null;

    if (won && distance !== null) {
      setWinResult({ expression: trimmedExpression, distance });
      setLoss(null);
    } else {
      setWinResult(null);
      setLoss({ reason: failure ?? "invalid" });
    }

    // Keep one entry per expression, newest first.
    setHistory((previous) => [
      { expression: trimmedExpression, valid, distance },
      ...previous.filter((entry) => entry.expression !== trimmedExpression),
    ]);

    if (!alreadySubmitted) {
      try {
        const result = await saveAttempt({
          puzzleId,
          functionExpr: trimmedExpression,
          success: won,
          distance,
        });
        if (result.error) setSaveError(result.error);
      } catch (error) {
        console.error("[attempts] failed to save:", error);
        setSaveError("Couldn't save your attempt.");
      }
    }
  }

  const formattedDate = new Date(`${puzzleDate}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });

  return (
    <div className="grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-6 self-center py-4 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <WinDialog result={winResult} />
      <section
        aria-label="Game graph"
        className="graph-section flex min-h-0 min-w-0 items-center justify-center lg:h-full"
      >
        <div className="graph-frame relative">
          <div className="absolute left-[5%] right-[5%] top-[5%] z-10 flex -translate-y-[calc(100%+0.75rem)] flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LeaderboardButton puzzleId={puzzleId} />
              <HowToPlayButton />
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-x-3 rounded bg-white px-3 py-2 font-sans text-sm text-black">
              <span className="font-bold">Daily challenge</span>
              <time dateTime={puzzleDate}>
                {formattedDate}
              </time>
            </div>
          </div>
          <GameGraphLoader
            points={points}
            obstacles={obstacles}
            startPoint={startPoint}
            endPoint={endPoint}
          />
          <FunctionHistory entries={history} />
        </div>
      </section>

      <div className="calculator-panel min-h-0 w-full max-w-sm space-y-6 justify-self-center lg:max-h-full lg:overflow-y-auto lg:p-1 lg:justify-self-end">
        <FunctionInput onSubmit={handleFunctionSubmit} />

        {history.length > 0 && (
          <p className="text-sm text-zinc-400">Attempts: {history.length}</p>
        )}

        {loss && !winResult && (
          <p role="status" className="mt-3 text-amber-300">
            Attempt {history.length}:{" "}
            {loss.reason === "collision"
              ? "your function hit an obstacle."
              : loss.reason === "missed"
                ? "your function missed the target."
                : "that function couldn't be plotted."}
          </p>
        )}

        {saveError && (
          <p role="alert" className="mt-3 text-amber-300">
            {saveError}
          </p>
        )}
      </div>
    </div>
  );
}
