import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { Children, isValidElement, type ReactNode } from "react";
import type { Graphics } from "pixi.js";

import GameGraph from "@/components/GameGraph";
import { toScreen } from "@/lib/graphTransform";
import { SCALE_X, SCALE_Y } from "@/lib/graphConstants";
import type { MathPoint, Obstacle } from "@/lib/Types";

const mockApplication = jest.fn();

interface GraphicsLayerProps {
  draw: (graphics: Graphics) => void;
}

// Skip PixiJS ESM/WebGL internals in JSDOM.
jest.mock("pixi.js", () => ({
  Graphics: class MockGraphics {},
  Text: class MockText {},
}));

// Capture graphics layers instead of mounting a real canvas.
jest.mock("@pixi/react", () => ({
  Application: (props: { children: ReactNode }) => {
    mockApplication(props);
    return <div data-testid="pixi-application" />;
  },
  extend: jest.fn(),
}));

function getLayers() {
  const call = mockApplication.mock.calls.at(-1);
  if (!call) throw new Error("Application not rendered");
  return Children.toArray(call[0].children as ReactNode);
}

function drawLayer(index: number, graphics: Graphics): void {
  const layer = getLayers()[index];
  if (!isValidElement<GraphicsLayerProps>(layer)) {
    throw new Error(`Missing graphics layer ${index}`);
  }
  layer.props.draw(graphics);
}

function getDrawCallback(index: number): GraphicsLayerProps["draw"] {
  const layer = getLayers()[index];
  if (!isValidElement<GraphicsLayerProps>(layer)) {
    throw new Error(`Missing graphics layer ${index}`);
  }
  return layer.props.draw;
}

function makeGraphics() {
  return {
    clear: jest.fn().mockReturnThis(),
    moveTo: jest.fn().mockReturnThis(),
    lineTo: jest.fn().mockReturnThis(),
    ellipse: jest.fn().mockReturnThis(),
    rect: jest.fn().mockReturnThis(),
    circle: jest.fn().mockReturnThis(),
    fill: jest.fn().mockReturnThis(),
    stroke: jest.fn().mockReturnThis(),
  };
}

describe("GameGraph - convert only at the rendering boundary", () => {
  beforeEach(() => mockApplication.mockClear());

  test("renders the PixiJS application and graph container", () => {
    const { container } = render(<GameGraph />);
    expect(screen.getByTestId("pixi-application")).toBeInTheDocument();
    expect(container.querySelector(".game-graph")).toBeInTheDocument();
  });

  test("creates four graphics layers: grid, curve, obstacles, endpoints", () => {
    render(<GameGraph />);
    const layers = getLayers();
    expect(layers).toHaveLength(4);
    layers.forEach((layer) => {
      expect(isValidElement(layer)).toBe(true);
      if (isValidElement(layer)) expect(layer.type).toBe("pixiGraphics");
    });
  });

  test("renders without mathematical points or obstacles", () => {
    expect(() => render(<GameGraph points={[]} obstacles={[]} />)).not.toThrow();
  });

  test("updates curve drawing when mathematical input points change", () => {
    const { rerender } = render(<GameGraph points={[]} obstacles={[]} />);
    const initial = getDrawCallback(1);
    rerender(
      <GameGraph points={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} obstacles={[]} />
    );
    expect(getDrawCallback(1)).not.toBe(initial);
  });

  test("converts a mathematical line to screen coordinates just before drawing", () => {
    const points: MathPoint[] = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ];
    const original = points.map((point) => ({ ...point }));
    render(<GameGraph points={points} />);

    const graphics = makeGraphics();
    drawLayer(1, graphics as unknown as Graphics);

    const start = toScreen(0, 0);
    const end = toScreen(1, 1);
    expect(graphics.moveTo).toHaveBeenCalledWith(start.sx, start.sy);
    expect(graphics.lineTo).toHaveBeenCalledWith(end.sx, end.sy);
    expect(graphics.stroke).toHaveBeenCalledTimes(1);
    expect(points).toEqual(original); // Rendering must not change game-state points.
  });

  test("does not draw a curve when fewer than two mathematical points exist", () => {
    render(<GameGraph points={[{ x: 0, y: 0 }]} />);
    const graphics = makeGraphics();
    drawLayer(1, graphics as unknown as Graphics);
    expect(graphics.clear).toHaveBeenCalled();
    expect(graphics.moveTo).not.toHaveBeenCalled();
    expect(graphics.stroke).not.toHaveBeenCalled();
  });

  test("scales a mathematical circle to a pixel ellipse", () => {
    const obstacle: Obstacle = {
      shape: "circle", x: 2, y: -3, radius: 1.5,
    };
    render(<GameGraph obstacles={[obstacle]} />);
    const graphics = makeGraphics();
    drawLayer(2, graphics as unknown as Graphics);

    const { sx, sy } = toScreen(obstacle.x, obstacle.y);
    expect(graphics.ellipse).toHaveBeenCalledWith(
      sx, sy, 1.5 * Math.abs(SCALE_X), 1.5 * Math.abs(SCALE_Y)
    );
    expect(graphics.circle).not.toHaveBeenCalled();
    expect(graphics.fill).toHaveBeenCalledWith({ color: 0xf8385d });
  });

  test("scales mathematical rectangle width and height to pixels", () => {
    const obstacle: Obstacle = {
      shape: "rectangle", x: -2, y: 3, width: 4, height: 2, color: 0xabcdef,
    };
    render(<GameGraph obstacles={[obstacle]} />);
    const graphics = makeGraphics();
    drawLayer(2, graphics as unknown as Graphics);

    const { sx, sy } = toScreen(obstacle.x, obstacle.y);
    const width = 4 * Math.abs(SCALE_X);
    const height = 2 * Math.abs(SCALE_Y);
    expect(graphics.rect).toHaveBeenCalledWith(
      sx - width / 2, sy - height / 2, width, height
    );
    expect(graphics.fill).toHaveBeenCalledWith({ color: 0xabcdef });
  });

  test("does not mutate mathematical obstacles when rendering", () => {
    const obstacles: Obstacle[] = [
      { shape: "circle", x: 1, y: 2, radius: 3 },
      { shape: "rectangle", x: 4, y: -1, width: 2, height: 5 },
    ];
    const original = obstacles.map((o) => ({ ...o }));
    render(<GameGraph obstacles={obstacles} />);
    drawLayer(2, makeGraphics() as unknown as Graphics);
    expect(obstacles).toEqual(original);
  });

  test("transforms endpoint positions but keeps UI-marker radius at 7px", () => {
    const startPoint: MathPoint = { x: 0, y: 0 };
    const endPoint: MathPoint = { x: 10, y: 10 };
    render(<GameGraph startPoint={startPoint} endPoint={endPoint} />);
    const graphics = makeGraphics();
    drawLayer(3, graphics as unknown as Graphics);

    const start = toScreen(0, 0);
    const end = toScreen(10, 10);
    expect(graphics.circle).toHaveBeenNthCalledWith(1, start.sx, start.sy, 7);
    expect(graphics.circle).toHaveBeenNthCalledWith(2, end.sx, end.sy, 7);
    expect(graphics.fill).toHaveBeenNthCalledWith(1, { color: 0x22c55e });
    expect(graphics.fill).toHaveBeenNthCalledWith(2, { color: 0x3b82f6 });
  });

  test("does not draw markers when no endpoints are supplied", () => {
    render(<GameGraph />);
    const graphics = makeGraphics();
    drawLayer(3, graphics as unknown as Graphics);
    expect(graphics.clear).toHaveBeenCalledTimes(1);
    expect(graphics.circle).not.toHaveBeenCalled();
  });

  test("updates endpoint callback when start/end positions change", () => {
    const { rerender } = render(<GameGraph startPoint={{ x: 0, y: 0 }} />);
    const before = getDrawCallback(3);
    rerender(<GameGraph startPoint={{ x: 1, y: 1 }} />);
    expect(getDrawCallback(3)).not.toBe(before);
  });
});
