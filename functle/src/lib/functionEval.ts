// generates the array of points needed for pixi to graph
import { compile } from "mathjs";
import type { MathPoint } from "@/lib/Types";

export function generateGraphPoints(
  expression: string,
  xMin = -10, // graph goes from -10 to 50 by default
  xMax = 50,
  step = 0.1
): MathPoint[] {
  if (!expression.trim()) {
    throw new Error("Expression cannot be empty");
  }

  if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || !Number.isFinite(step) ||
      step <= 0 || xMin >= xMax) {
  throw new Error("Invalid sampling range");
  }

  const compiled = compile(expression);
  const points: MathPoint[] = [];

  const sampleCount = Math.ceil((xMax - xMin) / step);
  const MAX_SAMPLES = 100_000;
  if (!Number.isFinite(sampleCount) || sampleCount + 1 > MAX_SAMPLES) {
    throw new Error("Sampling range exceeds maximum sample count");
  }

  for (let i = 0; i <= sampleCount; i++) {
    const x = i === sampleCount ? xMax : Math.min(xMin + i * step, xMax);

    let y: unknown;

    try {
      y = compiled.evaluate({ x });
    } catch {
      // Skip undefined points
      continue;
    }

    // Graph only finite real-valued results
    if (typeof y !== "number" || !Number.isFinite(y)) {
      continue;
    }

    points.push({ x, y });
  }

  return points;
}
