
import {
  circleRowToObstacle,
  rectRowToObstacle,
} from "@/lib/obstacleRows";

describe("Obstacle Row Conversion", () => {
  test("converts a circle using mathematical coordinates", () => {
    expect(
      circleRowToObstacle({ x: 3, y: 3, radius: 2 })
    ).toEqual({
      shape: "circle",
      x: 3,
      y: 3,
      radius: 2,
    });
  });

  test("converts rectangle bottom-left coordinates to center", () => {
    expect(
      rectRowToObstacle({
        x: 2,
        y: 0,
        width: 1,
        height: 2,
      })
    ).toEqual({
      shape: "rectangle",
      x: 2.5,
      y: 1,
      width: 1,
      height: 2,
    });
  });

  test("rejects invalid circle dimensions", () => {
    expect(
      circleRowToObstacle({ x: 0, y: 0, radius: -1 })
    ).toBeNull();
  });

  test("rejects invalid rectangle dimensions", () => {
    expect(
      rectRowToObstacle({
        x: 0,
        y: 0,
        width: 0,
        height: 2,
      })
    ).toBeNull();
  });

  test("rejects non-finite coordinates", () => {
    expect(
      circleRowToObstacle({ x: NaN, y: 0, radius: 1 })
    ).toBeNull();
  });
});
