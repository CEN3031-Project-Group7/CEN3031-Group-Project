import { compile } from "mathjs";
import { MAX_X, MAX_Y, MIN_X, MIN_Y, X_TICKS, Y_TICKS } from "@/lib/graphConstants";
import type { Circle } from "@/lib/puzzle-input";

type Point = { x: number; y: number } | null;

// svg uses y going down, so flip it. 1 svg unit = 1 graph unit
const sx = (x: number) => x - MIN_X;
const sy = (y: number) => MAX_Y - y;

// path for the function, broken wherever it's undefined or leaves the graph
function functionPath(expr: string) {
  if (!expr.trim()) return "";
  let compiled;
  try {
    compiled = compile(expr);
  } catch {
    return "";
  }

  let d = "";
  let drawing = false;
  for (let x = MIN_X; x <= MAX_X; x += 0.1) {
    let y: unknown;
    try {
      y = compiled.evaluate({ x });
    } catch {
      y = NaN;
    }
    if (typeof y === "number" && Number.isFinite(y) && y >= MIN_Y && y <= MAX_Y) {
      d += `${drawing ? "L" : "M"}${sx(x).toFixed(2)} ${sy(y).toFixed(2)}`;
      drawing = true;
    } else {
      drawing = false;
    }
  }
  return d;
}

// quick look at the puzzle while filling the form, same layout as the game graph
export function PuzzlePreview({
  start,
  end,
  circles,
  expr,
}: {
  start: Point;
  end: Point;
  circles: Circle[];
  expr: string;
}) {
  const width = MAX_X - MIN_X;
  const height = MAX_Y - MIN_Y;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="aspect-square w-full max-w-sm border border-slate-700 bg-black"
      role="img"
      aria-label="Puzzle preview"
    >
      {X_TICKS.map((x) => (
        <line key={`x${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={height} stroke="#334155" strokeWidth={0.1} />
      ))}
      {Y_TICKS.map((y) => (
        <line key={`y${y}`} x1={0} x2={width} y1={sy(y)} y2={sy(y)} stroke="#334155" strokeWidth={0.1} />
      ))}
      <line x1={sx(0)} x2={sx(0)} y1={0} y2={height} stroke="white" strokeWidth={0.2} />
      <line x1={0} x2={width} y1={sy(0)} y2={sy(0)} stroke="white" strokeWidth={0.2} />

      {circles.map((c, i) => (
        <circle key={i} cx={sx(c.x)} cy={sy(c.y)} r={c.radius} fill="#f43f5e" />
      ))}

      <path d={functionPath(expr)} fill="none" stroke="#38bdf8" strokeWidth={0.3} />

      {start && <circle cx={sx(start.x)} cy={sy(start.y)} r={0.8} fill="#22c55e" />}
      {end && <circle cx={sx(end.x)} cy={sy(end.y)} r={0.8} fill="#eab308" />}
    </svg>
  );
}
