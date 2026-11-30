import { fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";

import { saveAttempt } from "@/lib/attempts";
import Game from "@/components/Game";
import { generateGraphPoints } from "@/lib/functionEval";
import type { MathPoint, Obstacle } from "@/lib/Types";

// Exercise the real FunctionInput, functionEval, pathLength and Game logic.
// Do not mount PixiJS; inspect the MATHEMATICAL data supplied to its loader.
jest.mock("@/components/GameGraphLoader", () => ({
  __esModule: true,
  default: ({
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
      data-testid="mock-game-graph"
      data-points={JSON.stringify(points ?? [])}
      data-obstacles={JSON.stringify(obstacles ?? [])}
      data-start={JSON.stringify(startPoint ?? null)}
      data-end={JSON.stringify(endPoint ?? null)}
    />
  ),
}));

jest.mock("@/lib/attempts", () => ({ saveAttempt: jest.fn().mockResolvedValue({}) }));
jest.mock("@/app/game/actions", () => ({ loadLeaderboard: jest.fn().mockResolvedValue([]) }));

const defaultStart: MathPoint = { x: 0, y: 0 };
const defaultEnd: MathPoint = { x: 10, y: 10 };

function renderGame({
  obstacles = [],
  startPoint = defaultStart,
  endPoint = defaultEnd,
}: {
  obstacles?: Obstacle[];
  startPoint?: MathPoint;
  endPoint?: MathPoint;
} = {}) {
  return render(
    <Game puzzleId={1} puzzleDate="2026-11-30" obstacles={obstacles} startPoint={startPoint} endPoint={endPoint} />
  );
}

function getGraphData<T>(attribute: string): T {
  const graph = screen.getByTestId("mock-game-graph");
  const value = graph.getAttribute(attribute);
  if (value === null) throw new Error(`Missing ${attribute}`);
  return JSON.parse(value) as T;
}

function getGraphPoints(): MathPoint[] {
  return getGraphData<MathPoint[]>("data-points");
}

function submitExpression(expression: string) {
  const input = screen.getByRole("textbox", { name: "Function" });
  fireEvent.change(input, { target: { value: expression } });
  fireEvent.click(screen.getByRole("button", { name: "Enter" }));
}

function latestDistance() {
  const list = screen.queryByRole("list", { name: "Submitted functions" });
  const latest = list ? within(list).queryAllByRole("listitem")[0] : null;
  return latest ? within(latest).queryByText(/units/) : null;
}

function getDisplayedDistance(): number {
  const label = latestDistance()?.textContent ?? "";
  const match = label.match(/Path Distance:\s*([\d.]+)\s*units/);
  if (!match) throw new Error(`Unexpected distance label: ${label}`);
  return Number(match[1]);
}

describe("Game integration - mathematical coordinates", () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = jest.fn();
    jest.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
  });

  afterEach(() => jest.restoreAllMocks());

  test("saves a successful measurement for the current puzzle", async () => {
    renderGame();
    submitExpression("x");
    await waitFor(() => expect(saveAttempt).toHaveBeenCalledWith({
      puzzleId: 1, functionExpr: "x", success: true,
      distance: expect.closeTo(10 * Math.SQRT2, 5),
    }));
  });

  test("saves a failed measurement without a distance", async () => {
    renderGame();
    submitExpression("x +");
    await waitFor(() => expect(saveAttempt).toHaveBeenCalledWith({
      puzzleId: 1, functionExpr: "x +", success: false, distance: null,
    }));
  });

  test("renders the input and graph loader", () => {
    renderGame();
    expect(screen.getByRole("textbox", { name: "Function" })).toBeInTheDocument();
    expect(screen.getByTestId("mock-game-graph")).toBeInTheDocument();
  });

  test("starts with no plotted points and no distance", () => {
    renderGame();
    expect(getGraphPoints()).toEqual([]);
    expect(latestDistance()).not.toBeInTheDocument();
  });

  test("shows an empty history until a non-empty function is submitted", () => {
    renderGame();

    fireEvent.change(screen.getByRole("textbox", { name: "Function" }), {
      target: { value: "x^2" },
    });
    expect(screen.queryByRole("list", { name: "Submitted functions" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Function history" })).toBeInTheDocument();

    submitExpression("   ");

    expect(screen.queryByRole("list", { name: "Submitted functions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    submitExpression("x");
    const history = screen.getByRole("list", { name: "Submitted functions" });
    expect(within(history).getAllByRole("listitem")).toHaveLength(1);
    expect(within(history).getByText("f(x) = x")).toBeInTheDocument();

    submitExpression("   ");
    expect(within(history).getAllByRole("listitem")).toHaveLength(1);
  });

  test("keeps unique expressions and moves repeated submissions to the top", () => {
    renderGame({ endPoint: { x: 10, y: 100 } });

    submitExpression("x^2");
    const validPoints = getGraphPoints();
    submitExpression("x +");
    expect(getGraphPoints()).toEqual(validPoints);
    submitExpression("  x^2  ");

    const history = screen.getByRole("list", { name: "Submitted functions" });
    const entries = within(history).getAllByRole("listitem");
    expect(entries).toHaveLength(2);
    expect(entries[0]).toHaveTextContent("f(x) = x^2");
    expect(entries[1]).toHaveTextContent("f(x) = x +");
    expect(entries[1]).toHaveTextContent("Invalid expression");
    expect(within(history).getAllByText("Invalid expression")).toHaveLength(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(latestDistance()).toBeInTheDocument();
  });

  test("passes the start and end points UNCHANGED to the loader", () => {
    const startPoint = { x: -2.5, y: 3 };
    const endPoint = { x: 6, y: -4 };
    renderGame({ startPoint, endPoint });
    expect(getGraphData<MathPoint>("data-start")).toEqual(startPoint);
    expect(getGraphData<MathPoint>("data-end")).toEqual(endPoint);
  });

  test("passes mathematical obstacles UNCHANGED to the loader", () => {
    const obstacles: Obstacle[] = [
      { shape: "circle", x: 2, y: 3, radius: 1.5 },
      { shape: "rectangle", x: -1, y: 4, width: 2, height: 5 },
    ];
    renderGame({ obstacles });
    expect(getGraphData<Obstacle[]>("data-obstacles")).toEqual(obstacles);
  });

  test("submitting y=x passes MathPoint[] (NOT pixels) to the loader", () => {
    renderGame();
    submitExpression("x");
    expect(getGraphPoints()).toEqual(generateGraphPoints("x"));
    expect(getGraphPoints()).toContainEqual({ x: 2, y: 2 });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("submitting x^2 plots the quadratic when endpoints match", () => {
    renderGame({ endPoint: { x: 10, y: 100 } });
    submitExpression("x^2");
    expect(getGraphPoints()).toContainEqual({ x: 2, y: 4 });
    expect(latestDistance()).toBeInTheDocument();
  });

  test("submitting a linear expression plots mathematical points", () => {
    renderGame({ startPoint: { x: 0, y: 1 }, endPoint: { x: 10, y: 21 } });
    submitExpression("2*x+1");
    expect(getGraphPoints()).toContainEqual({ x: 1, y: 3 });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("keyboard Enter submits the expression", () => {
    renderGame({ endPoint: { x: 2, y: 8 } });
    const input = screen.getByRole("textbox", { name: "Function" });
    fireEvent.change(input, { target: { value: "x^3" } });
    expect(getGraphPoints()).toEqual([]);
    fireEvent.keyDown(input, { key: "Enter", code: "Enter" });
    expect(getGraphPoints()).toContainEqual({ x: 2, y: 8 });
  });

  test("replaces graph points when another VALID expression is submitted", () => {
    renderGame();
    submitExpression("x");
    const straight = getGraphPoints();
    submitExpression("x + x*(10-x)/10");
    const curve = getGraphPoints();
    expect(straight).toContainEqual({ x: 2, y: 2 });
    expect(curve).toContainEqual({ x: 2, y: 3.6 });
    expect(curve).not.toEqual(straight);
  });

  test("reports invalid mathematical syntax", () => {
    renderGame();
    submitExpression("x +");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(latestDistance()).not.toBeInTheDocument();
  });

  test("rejects an empty expression", () => {
    renderGame();
    fireEvent.click(screen.getByRole("button", { name: "Enter" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("a valid expression recovers after a silently rejected submission", () => {
    renderGame();
    submitExpression("x +");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    submitExpression("x");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(getGraphPoints().length).toBeGreaterThan(0);
  });

  test("does not underestimate a highly oscillating solution", () => {
    renderGame({
      startPoint: { x: 0, y: 0 },
      endPoint: { x: 1, y: 0 },
    });

    submitExpression("sin(200*pi*x)");

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();

    expect(
      latestDistance()
    ).toBeInTheDocument();

    expect(getDisplayedDistance()).toBeCloseTo(400, 1);
  });
  
  test("typing without submitting does not update the graph or distance", () => {
    renderGame();
    fireEvent.change(screen.getByRole("textbox", { name: "Function" }), {
      target: { value: "x" },
    });
    expect(getGraphPoints()).toEqual([]);
    expect(latestDistance()).not.toBeInTheDocument();
  });

  test("calculates 14.14 graph units for y=x over (0,0) to (10,10)", () => {
    renderGame();
    submitExpression("x");
    expect(latestDistance()).toHaveTextContent("14.14 units");
    expect(getDisplayedDistance()).toBeCloseTo(10 * Math.SQRT2, 2);
  });

  test("a curved path has greater arc length than the straight route", () => {
    renderGame();
    submitExpression("x");
    const straight = getDisplayedDistance();
    submitExpression("x + x*(10-x)/10");
    expect(getDisplayedDistance()).toBeGreaterThan(straight);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("typing after a valid submission does not recalculate until submitted", () => {
    renderGame();
    submitExpression("x");
    fireEvent.change(screen.getByRole("textbox", { name: "Function" }), {
      target: { value: "x + x*(10-x)/10" },
    });
    expect(latestDistance()).toHaveTextContent("14.14 units");
  });

  
  test("accepts the visually close sine path from the reported puzzle", () => {
    renderGame({ startPoint: { x: 0, y: 0 }, endPoint: { x: 40, y: 0 } });
    submitExpression("10*sin(x/6.35)");
    expect(latestDistance()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Successful function" })).toBeInTheDocument();
  });

  test("rejects an endpoint miss beyond the relaxed tolerance", () => {
    renderGame();
    submitExpression("x + 1.01");
    expect(latestDistance()).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Successful function" })).not.toBeInTheDocument();
  });

  test("plots a function that misses an endpoint but rejects the path", () => {
    renderGame();

    submitExpression("x^2");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(latestDistance()).not.toBeInTheDocument();

    expect(
      latestDistance()
    ).not.toBeInTheDocument();

    expect(getGraphPoints()).toEqual(
      generateGraphPoints("x^2")
    );

    // History validity means graphable, not a successful puzzle solution.
    const history = screen.getByRole("list", { name: "Submitted functions" });
    const entry = within(history).getByRole("listitem");
    expect(entry).toHaveTextContent("f(x) = x^2");
    expect(within(entry).queryByText("Invalid expression")).not.toBeInTheDocument();
  });

  test("plots an unsuccessful path without a distance on its history entry", () => {
    renderGame();

    submitExpression("x");

    expect(
      latestDistance()
    ).toBeInTheDocument();

    submitExpression("x^2");

    expect(getGraphPoints()).toEqual(
      generateGraphPoints("x^2")
    );

    expect(
      latestDistance()
    ).not.toBeInTheDocument();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(latestDistance()).not.toBeInTheDocument();
  });

  test("an invalid submission has no distance and retains the last valid curve", () => {
    renderGame();
    submitExpression("x");
    const lastValid = getGraphPoints();
    submitExpression("x +");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(latestDistance()).not.toBeInTheDocument();
    expect(getGraphPoints()).toEqual(lastValid);
  });

  test("supports reversed start/end ordering", () => {
    renderGame({ startPoint: { x: 10, y: 10 }, endPoint: { x: 0, y: 0 } });
    submitExpression("x");
    expect(getDisplayedDistance()).toBeCloseTo(10 * Math.SQRT2, 2);
  });

  test("supports fractional endpoint x values", () => {
    renderGame({
      startPoint: { x: 0.125, y: 0.125 },
      endPoint: { x: 0.375, y: 0.375 },
    });
    submitExpression("x");
    expect(getDisplayedDistance()).toBeCloseTo(0.25 * Math.SQRT2, 2);
  });

  test("rejects endpoints sharing the same x coordinate", () => {
    renderGame({ startPoint: { x: 1, y: 1 }, endPoint: { x: 1, y: 2 } });
    submitExpression("x");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(latestDistance()).not.toBeInTheDocument();
  });

  test("rejects a function that is undefined at a sampled position", () => {
    // Both endpoints match, so rejection cannot be due to endpoint validation.
    renderGame({
      startPoint: { x: 0, y: -0.2 },
      endPoint: { x: 10, y: 0.2 },
    });
    submitExpression("1/(x-5)");

    // Adaptive refinement may detect nonconvergence before sampling the pole.
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(latestDistance()).not.toBeInTheDocument();
    expect(latestDistance()).not.toBeInTheDocument();
  });

  test.each([0.005, 0.0051])(
    "rejects a singularity at x=%p between fixed samples despite matching endpoints",
    (pole) => {
      const expression = `1/(x-${pole})`;
      renderGame({
        startPoint: { x: 0, y: 1 / -pole },
        endPoint: { x: 1, y: 1 / (1 - pole) },
      });

      submitExpression(expression);

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(latestDistance()).not.toBeInTheDocument();
      expect(getGraphPoints()).toEqual(generateGraphPoints(expression));

      // A graphable expression remains valid in history even if its path fails.
      const history = screen.getByRole("list", { name: "Submitted functions" });
      const entry = within(history).getByRole("listitem");
      expect(entry).toHaveTextContent(`f(x) = ${expression}`);
      expect(within(entry).queryByText("Invalid expression")).not.toBeInTheDocument();
    }
  );

  test("rejects a finite jump discontinuity with matching endpoints", () => {
    renderGame({
      startPoint: { x: 0, y: -1 },
      endPoint: { x: 1, y: 0 },
    });

    submitExpression("floor(x-0.123)");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(latestDistance()).not.toBeInTheDocument();
  });

  test("clears an existing distance after a discontinuity and recovers on a valid submission", () => {
    renderGame({ endPoint: { x: 1, y: 1 } });

    submitExpression("x");
    expect(getDisplayedDistance()).toBeCloseTo(Math.SQRT2, 2);

    // The discontinuous expression still passes through (0,0) and (1,1).
    const expression = "x + x*(1-x)/(x-0.005)";
    submitExpression(expression);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(latestDistance()).not.toBeInTheDocument();
    expect(latestDistance()).not.toBeInTheDocument();

    submitExpression("x");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(getDisplayedDistance()).toBeCloseTo(Math.SQRT2, 2);

    const history = screen.getByRole("list", { name: "Submitted functions" });
    const entries = within(history).getAllByRole("listitem");
    expect(entries).toHaveLength(2);
    expect(entries[0]).toHaveTextContent("f(x) = x");
    expect(entries[1]).toHaveTextContent(`f(x) = ${expression}`);
  });

  test("accepts a steep continuous path with matching endpoints", () => {
    renderGame({ endPoint: { x: 1, y: 1000 } });

    submitExpression("1000*x");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(getDisplayedDistance()).toBeCloseTo(Math.hypot(1, 1000), 2);
  });

  test("allows a discontinuity outside the scored interval", () => {
    renderGame({
      startPoint: { x: 0, y: 1 },
      endPoint: { x: 1, y: 0.5 },
    });

    submitExpression("1/(x+1)");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(latestDistance()).toBeInTheDocument();
  });
});
