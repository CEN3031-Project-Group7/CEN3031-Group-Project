import { MAX_X, MAX_Y, MIN_X, MIN_Y } from "@/lib/graphConstants";

export type Circle = { x: number; y: number; radius: number };

export type PuzzleInput = {
  puzzleDate: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  circles: Circle[];
};

export const MAX_CIRCLES = 20;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function inGraph(x: number, y: number) {
  return x > MIN_X && x < MAX_X && y > MIN_Y && y < MAX_Y;
}

function insideCircle(x: number, y: number, c: Circle) {
  return (x - c.x) ** 2 + (y - c.y) ** 2 <= c.radius ** 2;
}

// one circle per line as "x, y, radius". returns the circles or an error message
export function parseCircles(text: string): Circle[] | string {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length > MAX_CIRCLES) return `Max ${MAX_CIRCLES} circles.`;

  const circles: Circle[] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter(Boolean);
    const nums = parts.map(Number);
    if (nums.length !== 3 || nums.some((n) => !Number.isFinite(n))) {
      return `Circle on line ${i + 1} should be "x, y, radius".`;
    }
    const [x, y, radius] = nums;
    if (radius <= 0) return `Circle on line ${i + 1} needs a radius bigger than 0.`;
    if (!inGraph(x, y)) return `Circle on line ${i + 1} is outside the graph.`;
    circles.push({ x, y, radius });
  }
  return circles;
}

// checks the new puzzle form, returns the puzzle or an error message
export function parsePuzzleForm(formData: FormData): PuzzleInput | string {
  const puzzleDate = String(formData.get("puzzle_date") ?? "").trim();
  if (!DATE_RE.test(puzzleDate) || Number.isNaN(Date.parse(puzzleDate))) {
    return "Pick a date.";
  }

  const field = (name: string) => {
    const raw = String(formData.get(name) ?? "").trim();
    return raw === "" ? NaN : Number(raw);
  };
  const startX = field("start_x");
  const startY = field("start_y");
  const endX = field("end_x");
  const endY = field("end_y");

  if ([startX, startY, endX, endY].some((n) => !Number.isFinite(n))) {
    return "Start and end need numbers.";
  }
  if (!inGraph(startX, startY) || !inGraph(endX, endY)) {
    return `Points have to be inside the graph (x ${MIN_X} to ${MAX_X}, y ${MIN_Y} to ${MAX_Y}).`;
  }
  // f(x) only goes left to right, so the end has to be to the right
  if (endX <= startX) return "End x has to be bigger than start x.";

  const circles = parseCircles(String(formData.get("circles") ?? ""));
  if (typeof circles === "string") return circles;

  for (const c of circles) {
    if (insideCircle(startX, startY, c) || insideCircle(endX, endY, c)) {
      return `Circle at (${c.x}, ${c.y}) covers the start or end point.`;
    }
  }

  return { puzzleDate, startX, startY, endX, endY, circles };
}
