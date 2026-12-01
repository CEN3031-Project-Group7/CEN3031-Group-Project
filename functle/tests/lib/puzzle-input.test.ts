import { parseCircles, parsePuzzleForm } from "@/lib/puzzle-input";

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}

const valid = {
  puzzle_date: "2026-12-20",
  start_x: "0",
  start_y: "0",
  end_x: "40",
  end_y: "0",
  circles: "10, 0, 4\n30 0 4",
};

describe("parseCircles", () => {
  test("reads one circle per line, commas or spaces", () => {
    expect(parseCircles("10, 0, 4\n\n 30 -5 2.5 ")).toEqual([
      { x: 10, y: 0, radius: 4 },
      { x: 30, y: -5, radius: 2.5 },
    ]);
  });

  test("empty is fine", () => {
    expect(parseCircles("")).toEqual([]);
  });

  test.each(["10, 0", "10, 0, 4, 5", "a, b, c", "10, 0, 0", "100, 0, 4"])("rejects %p", (line) => {
    expect(typeof parseCircles(line)).toBe("string");
  });
});

describe("parsePuzzleForm", () => {
  test("accepts a valid puzzle", () => {
    expect(parsePuzzleForm(form(valid))).toEqual({
      puzzleDate: "2026-12-20",
      startX: 0,
      startY: 0,
      endX: 40,
      endY: 0,
      circles: [
        { x: 10, y: 0, radius: 4 },
        { x: 30, y: 0, radius: 4 },
      ],
    });
  });

  test("needs a date", () => {
    expect(parsePuzzleForm(form({ ...valid, puzzle_date: "" }))).toBe("Pick a date.");
  });

  test("needs all the numbers", () => {
    expect(parsePuzzleForm(form({ ...valid, end_y: "" }))).toBe("Start and end need numbers.");
  });

  test("points have to be inside the graph", () => {
    expect(typeof parsePuzzleForm(form({ ...valid, end_x: "60" }))).toBe("string");
  });

  test("end has to be to the right of the start", () => {
    expect(parsePuzzleForm(form({ ...valid, end_x: "-5" }))).toBe("End x has to be bigger than start x.");
  });

  test("circles can't cover the start or end", () => {
    expect(parsePuzzleForm(form({ ...valid, circles: "1, 0, 3" }))).toBe(
      "Circle at (1, 0) covers the start or end point.",
    );
  });
});
