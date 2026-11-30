"use client";

import { Application, extend } from "@pixi/react";
import { Graphics, Text } from "pixi.js";
import { useCallback } from "react";
import { clipLine } from "@/lib/clipLine";
import { toScreen, pointsToScreen } from "@/lib/graphTransform";

//our defined types
import type { MathPoint, Obstacle } from "@/lib/Types";
import {
  SCALE_X,
  SCALE_Y,
  GRAPH_HEIGHT,
  GRAPH_WIDTH,
  PLOT_BOTTOM,
  PLOT_LEFT,
  PLOT_RIGHT,
  PLOT_TOP,
  X_TICKS,
  Y_TICKS,
} from "@/lib/graphConstants";
;

extend({ Graphics });

const LABEL_STYLE = { fill: 0x94a3b8, fontSize: 12, fontFamily: ["SF Pro Text", "SF Pro Display", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"] };

// Draws gridlines, axes, and the tick numbers
function drawGrid(graphics: Graphics) {
  graphics.clear();
  // drop the previous run's labels before rebuilding the grid
  for (const child of graphics.removeChildren()) child.destroy();

  // grid lines
  for (const x of X_TICKS) {
    const { sx } = toScreen(x, 0);
    graphics.moveTo(sx, PLOT_TOP).lineTo(sx, PLOT_BOTTOM);
  }
  for (const y of Y_TICKS) {
    const { sy } = toScreen(0, y);
    graphics.moveTo(PLOT_LEFT, sy).lineTo(PLOT_RIGHT, sy);
  }
  graphics.stroke({ color: 0x334155, width: 1 });

  // coordinate axes (origin sits off-center because x spans -10..50)
  const origin = toScreen(0, 0);
  graphics.moveTo(origin.sx, PLOT_TOP).lineTo(origin.sx, PLOT_BOTTOM);
  graphics.moveTo(PLOT_LEFT, origin.sy).lineTo(PLOT_RIGHT, origin.sy);
  graphics.stroke({ color: 0xffffff, width: 2 });

  const labels: Text[] = [];

  // x-axis numbers, placed just below the horizontal axis
  for (const tick of X_TICKS) {
    const { sx } = toScreen(tick, 0);
    const label = new Text({ text: String(tick), style: LABEL_STYLE });
    label.anchor.set(0.5);
    label.position.set(sx, origin.sy + 16);
    labels.push(label);
  }

  // y-axis numbers, placed just left of the vertical axis
  for (const tick of Y_TICKS) {
    if (tick === 0) continue;
    const { sy } = toScreen(0, tick);
    const label = new Text({ text: String(tick), style: LABEL_STYLE });
    label.anchor.set(1, 0.5);
    label.position.set(origin.sx - 8, sy);
    labels.push(label);
  }

  graphics.addChild(...labels);
}




// draw a line connecting every point in order (points are already canvas pixels)
function drawLine(
  graphics: Graphics,
  mathPoints: MathPoint[]
) {
  graphics.clear();

  // Convert only when drawing
  const points = pointsToScreen(mathPoints);

  if (points.length < 2) return;

  const bounds = {
    left: PLOT_LEFT,
    right: PLOT_RIGHT,
    top: PLOT_TOP,
    bottom: PLOT_BOTTOM,
  };

  let hasVisibleSegments = false;

  for (let i = 1; i < points.length; i++) {
    const segment = clipLine(
      points[i - 1],
      points[i],
      bounds
    );

    if (!segment) continue;

    const [start, end] = segment;

    graphics.moveTo(start.x, start.y);
    graphics.lineTo(end.x, end.y);

    hasVisibleSegments = true;
  }

  if (hasVisibleSegments) {
    graphics.stroke({
      color: 0xf8385d,
      width: 2,
      alpha: 0.8,
    });
  }
}




// draw obstacles as circles or rectangles (points are canvas pixels)
function drawObstacles(
  graphics: Graphics,
  obstacles: Obstacle[]
) {
  graphics.clear();

  for (const obstacle of obstacles) {
    const color = obstacle.color ?? 0xf8385d;

    // Transform obstacle center to pixels
    const { sx, sy } = toScreen(
      obstacle.x,
      obstacle.y
    );

    if (obstacle.shape === "circle") {
      const radiusX = obstacle.radius * Math.abs(SCALE_X);
      const radiusY = obstacle.radius * Math.abs(SCALE_Y);
      graphics.ellipse(
        sx,
        sy,
        radiusX,
        radiusY
      );
    } else {
      const width = obstacle.width * Math.abs(SCALE_X);
      const height = obstacle.height * Math.abs(SCALE_Y);
      graphics.rect(
        sx - width / 2,
        sy - height / 2,
        width,
        height
      );
    }

    graphics
      .fill({ color })
      .stroke({
        color: 0xffffff,
        width: 1,
        alpha: 0.7,
    });
  }
}


function drawEndpoints(
  graphics: Graphics,
  startPoint?: MathPoint,
  endPoint?: MathPoint
) {
  graphics.clear();

  if (startPoint) {
    const { sx, sy } = toScreen(startPoint.x, startPoint.y);

    graphics
      .circle(sx, sy, 7)
      .fill({ color: 0x22c55e });
  }

  if (endPoint) {
    const { sx, sy } = toScreen(endPoint.x, endPoint.y);

    graphics
      .circle(sx, sy, 7)
      .fill({ color: 0x3b82f6 });
  }
}

interface GameGraphProps {
  points?: MathPoint[];
  obstacles?: Obstacle[];
  startPoint?: MathPoint;
  endPoint?: MathPoint;
}

// function to draw game grid; `points` and `obstacles` are canvas pixels
export default function GameGraph({
  points = [],
  obstacles = [],
  startPoint,
  endPoint,

}: GameGraphProps) {
  const drawLineBetweenPoints = useCallback(
    (graphics: Graphics) => drawLine(graphics, points),
    [points]
  );

  const drawObstacleShapes = useCallback(
    (graphics: Graphics) => drawObstacles(graphics, obstacles),
    [obstacles]
  );

  const drawEndpointMarkers = useCallback(
    (graphics: Graphics) => {
      drawEndpoints(graphics, startPoint, endPoint);
    },
    [startPoint, endPoint]
  );
  return (
    <div className="game-graph">
      <Application
        width={GRAPH_WIDTH}
        height={GRAPH_HEIGHT}
        background="#000000"
        antialias
      >
        <pixiGraphics draw={drawGrid} />
        <pixiGraphics draw={drawLineBetweenPoints} />
        <pixiGraphics draw={drawObstacleShapes} />
        <pixiGraphics draw={drawEndpointMarkers} />
      </Application>
    </div>
  );
}
