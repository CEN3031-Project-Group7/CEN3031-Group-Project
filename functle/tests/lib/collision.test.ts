import { collisionDetection } from "@/lib/collision";
import type { Obstacle } from "@/lib/Types";

const circle: Obstacle = { shape: "circle", x: 5, y: 5, radius: 2 };
// spans x: 3..7, y: 3..7
const rect: Obstacle = {
  shape: "rectangle",
  x: 5,
  y: 5,
  width: 4,
  height: 4,
};

describe("collisionDetection", () => {
  test("detects a segment crossing a circle", () => {
    expect(
      collisionDetection(
        [{ x: 0, y: 5 }, { x: 10, y: 5 }],
        [circle]
      )
    ).toBe(true);
  });

  test("detects a segment starting inside a circle", () => {
    expect(
      collisionDetection(
        [{ x: 5, y: 5 }, { x: 10, y: 5 }],
        [circle]
      )
    ).toBe(true);
  });

  test("treats a tangent as a circle collision", () => {
    expect(
      collisionDetection(
        [{ x: 0, y: 3 }, { x: 10, y: 3 }],
        [circle]
      )
    ).toBe(true);
  });

  test("ignores a segment that clears the circle", () => {
    expect(
      collisionDetection(
        [{ x: 0, y: 2 }, { x: 10, y: 2 }],
        [circle]
      )
    ).toBe(false);
  });

  test("detects a vertical segment through a circle", () => {
    expect(
      collisionDetection(
        [{ x: 5, y: 0 }, { x: 5, y: 10 }],
        [circle]
      )
    ).toBe(true);
  });

  test("handles a zero-length segment against a circle", () => {
    expect(
      collisionDetection([{ x: 5, y: 5 }, { x: 5, y: 5 }], [circle])
    ).toBe(true);
    expect(
      collisionDetection([{ x: 20, y: 20 }, { x: 20, y: 20 }], [circle])
    ).toBe(false);
  });

  test("detects a segment crossing a rectangle", () => {
    expect(
      collisionDetection(
        [{ x: 0, y: 5 }, { x: 10, y: 5 }],
        [rect]
      )
    ).toBe(true);
  });

  test("detects a segment fully inside a rectangle", () => {
    expect(
      collisionDetection(
        [{ x: 4, y: 4 }, { x: 6, y: 6 }],
        [rect]
      )
    ).toBe(true);
  });

  test("treats touching a rectangle edge or corner as a collision", () => {
    expect(
      collisionDetection(
        [{ x: 0, y: 3 }, { x: 10, y: 3 }],
        [rect]
      )
    ).toBe(true);
    expect(
      collisionDetection(
        [{ x: 0, y: 0 }, { x: 3, y: 3 }],
        [rect]
      )
    ).toBe(true);
  });

  test("ignores a segment that clears the rectangle", () => {
    expect(
      collisionDetection(
        [{ x: 0, y: 2 }, { x: 10, y: 2 }],
        [rect]
      )
    ).toBe(false);
  });

  test("handles a zero-length segment against a rectangle", () => {
    expect(
      collisionDetection([{ x: 5, y: 5 }, { x: 5, y: 5 }], [rect])
    ).toBe(true);
    expect(
      collisionDetection([{ x: 20, y: 20 }, { x: 20, y: 20 }], [rect])
    ).toBe(false);
  });

  test("checks every segment of a polyline", () => {
    expect(
      collisionDetection(
        [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 5, y: 5 }],
        [circle]
      )
    ).toBe(true);
  });

  test("checks every obstacle", () => {
    expect(
      collisionDetection(
        [{ x: 0, y: 5 }, { x: 10, y: 5 }],
        [
          { shape: "circle", x: 5, y: 20, radius: 1 },
          circle,
        ]
      )
    ).toBe(true);
  });

  test("returns false without two points or obstacles", () => {
    expect(collisionDetection([], [circle])).toBe(false);
    expect(collisionDetection([{ x: 5, y: 5 }], [circle])).toBe(false);
    expect(
      collisionDetection([{ x: 0, y: 5 }, { x: 10, y: 5 }], [])
    ).toBe(false);
  });
});
