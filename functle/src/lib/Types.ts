/** a point in mathematical graph coordinates */
export type MathPoint = {
  x: number;
  y: number;
};

/** a point in canvas pixel coordinates */
export type ScreenPoint = {
  x: number;
  y: number;
};

type ObstacleBase = {
  /** Center x in mathematical coords */
  x: number;
  /** Center y in mathematical coords */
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
