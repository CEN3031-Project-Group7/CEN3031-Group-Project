import { compile } from "mathjs";
import type { Circle } from "@/lib/puzzle-input";

export type PuzzleShape = {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  circles: Circle[];
};

export type CheckResult = { ok: true } | { ok: false; reason: string };

// how close f(x) has to be to the start and end points
export const POINT_TOLERANCE = 0.1;

const SAMPLES = 2000;
// a jump bigger than this between two samples counts as a break in the graph (like tan)
const MAX_JUMP = 5;

// admin side check: does this function go from start to end without touching a circle?
// this is only to make sure a puzzle is solvable before publishing it, not the game's win check
export function checkSolution(expr: string, puzzle: PuzzleShape): CheckResult {
  if (!expr.trim()) return { ok: false, reason: "Write a function to test." };

  let f: (x: number) => unknown;
  try {
    const compiled = compile(expr);
    f = (x) => compiled.evaluate({ x });
  } catch {
    return { ok: false, reason: "Can't read that function." };
  }

  const { startX, startY, endX, endY, circles } = puzzle;
  const step = (endX - startX) / SAMPLES;
  let prev: number | null = null;

  for (let i = 0; i <= SAMPLES; i++) {
    const x = i === SAMPLES ? endX : startX + i * step;

    let y: unknown;
    try {
      y = f(x);
    } catch {
      return { ok: false, reason: `Not defined at x = ${round(x)}.` };
    }
    if (typeof y !== "number" || !Number.isFinite(y)) {
      return { ok: false, reason: `Not defined at x = ${round(x)}.` };
    }

    if (prev !== null && Math.abs(y - prev) > MAX_JUMP) {
      return { ok: false, reason: `Jumps near x = ${round(x)}.` };
    }
    prev = y;

    const hit = circles.find((c) => (x - c.x) ** 2 + (y - c.y) ** 2 <= c.radius ** 2);
    if (hit) return { ok: false, reason: `Hits the circle at (${hit.x}, ${hit.y}).` };

    if (i === 0 && Math.abs(y - startY) > POINT_TOLERANCE) {
      return { ok: false, reason: `Misses the start, f(${startX}) = ${round(y)}.` };
    }
    if (i === SAMPLES && Math.abs(y - endY) > POINT_TOLERANCE) {
      return { ok: false, reason: `Misses the end, f(${endX}) = ${round(y)}.` };
    }
  }

  return { ok: true };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
