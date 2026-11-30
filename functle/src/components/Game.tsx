"use client";

import { useState } from "react";

import { saveAttempt } from "@/lib/attempts";
import LeaderboardButton from "@/components/LeaderboardButton";
import HowToPlayButton from "@/components/HowToPlayButton";
import FunctionInput from "@/components/FunctionInput";
import GameGraphLoader from "@/components/GameGraphLoader";
import type { MathPoint, Obstacle } from "@/lib/Types";
import { generateGraphPoints, generateContinuousPathPoints } from "@/lib/functionEval";
import { calculatePathLength } from "@/lib/pathLength";

interface GameProps {
  puzzleId: number;
  obstacles: Obstacle[];
  startPoint: MathPoint;
  endPoint: MathPoint;
}

export default function Game({ puzzleId, obstacles, startPoint, endPoint, }: GameProps) {
  const [points, setPoints] = useState<MathPoint[]>([]);
  const [pathDistance, setPathDistance] = useState<number | null>(null);
  const [saveError, setSaveError] = useState("");
  const [error, setError] = useState("");
  const [history, setHistory] = useState<
    { expression: string; valid: boolean }[]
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
    setPathDistance(distance);
    setError("");
  } catch (error) {
    setPathDistance(null);
    setError(error instanceof Error ? error.message : "Invalid mathematical expression");
  }
    // function history
  if (trimmedExpression) {
    setHistory((previous) => [
      { expression: trimmedExpression, valid },
      ...previous,
    ]);
    try {
      const result = await saveAttempt({
        puzzleId,
        functionExpr: trimmedExpression,
        success: attemptDistance !== null,
        distance: attemptDistance,
      });
      setSaveError(result.error ?? "");
    } catch {
      setSaveError("Couldn't save your attempt.");
    }
  }
}

  return (
    <div className="grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-6 self-center py-4 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section
        aria-label="Game graph"
        className="graph-section flex min-h-0 min-w-0 items-center justify-center lg:h-full"
      >
        <div className="graph-frame relative">
          <div className="absolute left-[5%] top-[5%] z-10 flex -translate-y-[calc(100%+0.75rem)] items-center gap-2">
            <LeaderboardButton puzzleId={puzzleId} />
            <HowToPlayButton />
          </div>
          <GameGraphLoader
            points={points}
            obstacles={obstacles}
            startPoint={startPoint}
            endPoint={endPoint}
          />
        </div>
      </section>

      <div className="min-h-0 w-full max-w-sm space-y-6 justify-self-center lg:max-h-full lg:overflow-y-auto lg:p-1 lg:justify-self-end">
        <FunctionInput onSubmit={handleFunctionSubmit} />
        {saveError && <p role="status" className="text-amber-300">{saveError}</p>}

        {pathDistance !== null && (
          <p className="mt-3 text-white">
            Path Distance: {pathDistance.toFixed(2)} units
          </p>
        )}

        {error && (
          <p role="alert" className="mt-3 text-red-400">
            {error}
          </p>
        )}

        {history.length > 0 && (
          <section aria-label="Function history" className="rounded border border-zinc-700 bg-zinc-900 p-4">
            <ol className="max-h-48 space-y-2 overflow-y-auto" tabIndex={0} aria-label="Submitted functions">
              {history.map((entry, index) => (
                <li key={index} className="rounded border border-zinc-700 p-2">
                  <p className="break-all font-mono text-sm">f(x) = {entry.expression}</p>
                  {!entry.valid && (
                    <span className="text-xs text-red-400">Invalid expression</span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}
