import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";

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
    <Game obstacles={obstacles} startPoint={startPoint} endPoint={endPoint} />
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

function getDisplayedDistance(): number {
  const label = screen.getByText(/Path Distance:/).textContent ?? "";
  const match = label.match(/Path Distance:\s*([\d.]+)\s*units/);
  if (!match) throw new Error(`Unexpected distance label: ${label}`);
  return Number(match[1]);
}

describe("Game integration - mathematical coordinates", () => {
  beforeEach(() => {
    jest.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
  });

  afterEach(() => jest.restoreAllMocks());

  test("renders the input and graph loader", () => {
    renderGame();
    expect(screen.getByRole("textbox", { name: "Function" })).toBeInTheDocument();
    expect(screen.getByTestId("mock-game-graph")).toBeInTheDocument();
  });

  test("starts with no plotted points and no distance", () => {
    renderGame();
    expect(getGraphPoints()).toEqual([]);
    expect(screen.queryByText(/Path Distance:/)).not.toBeInTheDocument();
  });

  test("shows an empty history until a non-empty function is submitted", () => {
    render(<Game obstacles={[]} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Function" }), {
      target: { value: "x^2" },
    });
    expect(screen.queryByRole("list", { name: "Submitted functions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Function history" })).not.toBeInTheDocument();

    submitExpression("   ");

    expect(screen.queryByRole("list", { name: "Submitted functions" })).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  test("keeps repeated and invalid submissions in history, newest first", () => {
    render(<Game obstacles={[]} />);

    submitExpression("x^2");
    const validPoints = getGraphPoints();
    submitExpression("x +");
    expect(getGraphPoints()).toEqual(validPoints);
    submitExpression("  x^2  ");

    const history = screen.getByRole("list", { name: "Submitted functions" });
    const entries = within(history).getAllByRole("listitem");
    expect(entries).toHaveLength(3);
    expect(entries[0]).toHaveTextContent("f(x) = x^2");
    expect(entries[1]).toHaveTextContent("f(x) = x +");
    expect(entries[1]).toHaveTextContent("Invalid expression");
    expect(entries[2]).toHaveTextContent("f(x) = x^2");
    expect(within(history).getAllByText("Invalid expression")).toHaveLength(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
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
    expect(screen.getByText(/Path Distance:/)).toBeInTheDocument();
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
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.queryByText(/Path Distance:/)).not.toBeInTheDocument();
  });

  test("rejects an empty expression", () => {
    renderGame();
    fireEvent.click(screen.getByRole("button", { name: "Enter" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  test("a valid expression clears the previous error", () => {
    renderGame();
    submitExpression("x +");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    submitExpression("x");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(getGraphPoints().length).toBeGreaterThan(0);
  });

  test("typing without submitting does not update the graph or distance", () => {
    renderGame();
    fireEvent.change(screen.getByRole("textbox", { name: "Function" }), {
      target: { value: "x" },
    });
    expect(getGraphPoints()).toEqual([]);
    expect(screen.queryByText(/Path Distance:/)).not.toBeInTheDocument();
  });

  test("calculates 14.14 graph units for y=x over (0,0) to (10,10)", () => {
    renderGame();
    submitExpression("x");
    expect(screen.getByText(/Path Distance:/)).toHaveTextContent("14.14 units");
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
    expect(screen.getByText(/Path Distance:/)).toHaveTextContent("14.14 units");
  });

  
  test("plots a function that misses an endpoint but rejects the path", () => {
    renderGame();

    submitExpression("x^2");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Function does not pass through both endpoints"
    );

    expect(
      screen.queryByText(/Path Distance:/)
    ).not.toBeInTheDocument();

    expect(getGraphPoints()).toEqual(
      generateGraphPoints("x^2")
    );
  });

  test("plots an unsuccessful path and clears the previous distance", () => {
    renderGame();

    submitExpression("x");

    expect(
      screen.getByText(/Path Distance:/)
    ).toBeInTheDocument();

    submitExpression("x^2");

    expect(getGraphPoints()).toEqual(
      generateGraphPoints("x^2")
    );

    expect(
      screen.queryByText(/Path Distance:/)
    ).not.toBeInTheDocument();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Function does not pass through both endpoints"
    );
  });

  test("an invalid submission clears the distance but retains the last valid curve", () => {
    renderGame();
    submitExpression("x");
    const lastValid = getGraphPoints();
    submitExpression("x +");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.queryByText(/Path Distance:/)).not.toBeInTheDocument();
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
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Start and end must have different x-coordinates"
    );
  });

  test("rejects a function that is undefined at a sampled position", () => {
    renderGame();
    submitExpression("1/(x-5)");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Function is undefined along the path"
    );
  });
});
