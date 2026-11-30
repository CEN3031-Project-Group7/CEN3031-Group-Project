// makes sure thaat the graph is only loaded on the client side (in the browser)
"use client";

import dynamic from "next/dynamic";
import type { MathPoint, Obstacle } from "@/lib/Types";


const GameGraph = dynamic(() => import("./GameGraph"), {
  ssr: false, // sets server side rendering false
});

interface GameGraphLoaderProps {
  points?: MathPoint[];
  obstacles?: Obstacle[];
  startPoint?: MathPoint;
  endPoint?: MathPoint;
}

export default function GameGraphLoader({
  points,
  obstacles,
  startPoint,
  endPoint,
}: GameGraphLoaderProps) {
  return (
    <GameGraph
      points={points}
      obstacles={obstacles}
      startPoint={startPoint}
      endPoint={endPoint}
    />
  );
}
