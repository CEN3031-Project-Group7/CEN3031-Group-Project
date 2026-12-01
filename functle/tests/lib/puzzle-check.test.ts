import { checkSolution } from "@/lib/puzzle-check";

// same as the 2026-11-30 puzzle
const puzzle = {
  startX: 0,
  startY: 0,
  endX: 40,
  endY: 0,
  circles: [
    { x: 10, y: 0, radius: 4 },
    { x: 30, y: 0, radius: 4 },
  ],
};

describe("checkSolution", () => {
  test("accepts a function that goes around the circles", () => {
    expect(checkSolution("10*sin(pi*x/20)", puzzle)).toEqual({ ok: true });
  });

  test("the straight line hits a circle", () => {
    expect(checkSolution("0", puzzle)).toEqual({ ok: false, reason: "Hits the circle at (10, 0)." });
  });

  test("has to start at the start point", () => {
    expect(checkSolution("10*sin(pi*x/20) + 1", puzzle)).toEqual({
      ok: false,
      reason: "Misses the start, f(0) = 1.",
    });
  });

  test("has to end at the end point", () => {
    const noCircles = { ...puzzle, circles: [] };
    expect(checkSolution("x/10", noCircles)).toEqual({ ok: false, reason: "Misses the end, f(40) = 4." });
  });

  test("rejects functions that break in the middle", () => {
    const noCircles = { ...puzzle, circles: [] };
    expect(checkSolution("1/(x-20)", noCircles).ok).toBe(false);
    expect(checkSolution("tan(x)", noCircles).ok).toBe(false);
  });

  test("handles empty and invalid input", () => {
    expect(checkSolution("  ", puzzle)).toEqual({ ok: false, reason: "Write a function to test." });
    expect(checkSolution("sin(", puzzle)).toEqual({ ok: false, reason: "Can't read that function." });
  });
});
