"use client";

import { useState } from "react";

import { saveAttempt } from "@/lib/attempts";
import LeaderboardButton from "@/components/LeaderboardButton";
import HowToPlayButton from "@/components/HowToPlayButton";
import FunctionHistory from "@/components/FunctionHistory";
import WinDialog from "@/components/WinDialog";
import FunctionInput from "@/components/FunctionInput";
import GameGraphLoader from "@/components/GameGraphLoader";
import type { MathPoint, Obstacle } from "@/lib/Types";
import { generateGraphPoints, generateContinuousPathPoints } from "@/lib/functionEval";
import { calculatePathLength } from "@/lib/pathLength";

interface GameProps {
  puzzleId: number;
  puzzleDate: string;
  obstacles: Obstacle[];
  startPoint: MathPoint;
  endPoint: MathPoint;
}

export default function Game({ puzzleId, puzzleDate, obstacles, startPoint, endPoint, }: GameProps) {
  const [points, setPoints] = useState<MathPoint[]>([]);
  const [winResult, setWinResult] = useState<{ expression: string; distance: number } | null>(null);
  const [history, setHistory] = useState<
    { expression: string; valid: boolean; success: boolean; distance: number | null }[]
  >([]);

async function handleFunctionSubmit(expression: string) {
  const trimmedExpression = expression.trim();
  let valid = false;
  let attemptDistance: number | null = null;
  try {
    // Verify level endpoints
    const coordinates = [startPoint.x, startPoint.y, endPoint.x, endPoint.y,];

    if (!coordinates.every(Number.isFinite)) {
      throw new Error("Invalid level endpoints");
    }

    // A function y = f(x) cannot have two different
    // endpoints at the same x-coordinate.
    if (startPoint.x === endPoint.x) {
      throw new Error("Start and end must have different x-coordinates");
    }

    // Normalize interval boundaries
    const left = startPoint.x < endPoint.x ? startPoint : endPoint;
    const right = startPoint.x < endPoint.x ? endPoint : startPoint;

    // Generate points for the full graph
    const mathPoints = generateGraphPoints(expression);

    if (mathPoints.length < 2) {
      throw new Error("Function has insufficient valid points");
    }

    setPoints(mathPoints);
    valid = true;

    // Generate and validate adaptive path samples.
    const pathPoints = generateContinuousPathPoints(
      expression,
      left.x,
      right.x
    );

    const firstPoint = pathPoints[0];
    const lastPoint = pathPoints[pathPoints.length - 1];

    // Verify both endpoints were evaluated
    if (
      firstPoint.x !== left.x ||
      lastPoint.x !== right.x
    ) {
      throw new Error("Function does not reach both endpoints");
    }

    // Check endpoint y-coordinates
    const tolerance = 0.05;

    if (
      Math.abs(firstPoint.y - left.y) > tolerance ||
      Math.abs(lastPoint.y - right.y) > tolerance
    ) {
      throw new Error("Function does not pass through both endpoints");
    }

    // Calculate numerical arc length
    const distance = calculatePathLength(pathPoints,left.x, right.x);

    if (!Number.isFinite(distance) || distance <= 0) {
      throw new Error("Invalid path distance");
    }

    attemptDistance = distance;
    setWinResult({ expression: trimmedExpression, distance });
  } catch {
    attemptDistance = null;
  }
    // function history
  if (trimmedExpression) {
    setHistory((previous) => [
      { expression: trimmedExpression, valid, success: attemptDistance !== null, distance: attemptDistance },
      ...previous.filter((entry) => entry.expression !== trimmedExpression),
    ]);
    try {
      await saveAttempt({
        puzzleId,
        functionExpr: trimmedExpression,
        success: attemptDistance !== null,
        distance: attemptDistance,
      });
    } catch (error) {
      console.error("[attempts] failed to save:", error);
    }
  }
}

  return (
    <div className="grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-6 self-center py-4 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <WinDialog result={winResult} />
      <section
        aria-label="Game graph"
        className="graph-section graph-section-with-history flex min-h-0 min-w-0 items-center justify-center lg:h-full"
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
                {new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${puzzleDate}T00:00:00Z`))}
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
      </div>
    </div>
  );
}
