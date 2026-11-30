import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import GameGraphLoader from "@/components/GameGraphLoader";
import type { MathPoint, Obstacle } from "@/lib/Types";

// Replace next/dynamic with a component that captures forwarded props.
// The actual PixiJS renderer is tested separately in GameGraph.test.tsx.
jest.mock("next/dynamic", () => ({
  __esModule: true,
  default: () => ({
    points,
    obstacles,
    startPoint,
    endPoint,
  }: {
    points?: MathPoint[];
    obstacles?: Obstacle[];
    startPoint?: MathPoint;
    endPoint?: MathPoint;
  }) => (
    <div
      data-testid="mock-dynamic-graph"
      data-points={JSON.stringify(points ?? [])}
      data-obstacles={JSON.stringify(obstacles ?? [])}
      data-start={JSON.stringify(startPoint ?? null)}
      data-end={JSON.stringify(endPoint ?? null)}
    />
  ),
}));

function readAttribute<T>(name: string): T {
  const value = screen.getByTestId("mock-dynamic-graph").getAttribute(name);
  if (value === null) throw new Error(`Missing ${name}`);
  return JSON.parse(value) as T;
}

describe("GameGraphLoader", () => {
  test("forwards math points, math endpoints and math obstacles unchanged", () => {
    const points: MathPoint[] = [{ x: 0, y: 0 }, { x: 1, y: 2 }];
    const obstacles: Obstacle[] = [
      { shape: "circle", x: 3, y: -2, radius: 1 },
    ];
    const startPoint: MathPoint = { x: -5, y: 0 };
    const endPoint: MathPoint = { x: 5, y: 0 };

    render(
      <GameGraphLoader
        points={points}
        obstacles={obstacles}
        startPoint={startPoint}
        endPoint={endPoint}
      />
    );

    expect(readAttribute<MathPoint[]>("data-points")).toEqual(points);
    expect(readAttribute<Obstacle[]>("data-obstacles")).toEqual(obstacles);
    expect(readAttribute<MathPoint>("data-start")).toEqual(startPoint);
    expect(readAttribute<MathPoint>("data-end")).toEqual(endPoint);
  });
});
