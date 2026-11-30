/** A point in graph units. */
export type MathPoint = {
  x: number;
  y: number;
};

/** A point in canvas pixels. */
export type ScreenPoint = {
  x: number;
  y: number;
};

type ObstacleBase = {
  /** Center x in graph units. */
  x: number;
  /** Center y in graph units. */
  y: number;
  color?: number;
};

export type CircleObstacle = ObstacleBase & {
  shape: "circle";
  radius: number;
};

export type RectangleObstacle = ObstacleBase & {
  shape: "rectangle";
  width: number;
  height: number;
};

/** An obstacle on the game graph, drawn as a circle or rectangle. */
export type Obstacle = CircleObstacle | RectangleObstacle;

export interface PuzzleData {
  id: number;
  puzzleDate: string;
  obstacles: Obstacle[];
  startPoint: MathPoint;
  endPoint: MathPoint;
}
