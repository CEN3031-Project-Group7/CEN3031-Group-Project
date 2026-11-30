"use client";

import dynamic from "next/dynamic";
import type { GameGraphProps } from "./GameGraph";

// Pixi needs a browser canvas, so skip server rendering.
const GameGraph = dynamic(() => import("./GameGraph"), { ssr: false });

export default function GameGraphLoader(props: GameGraphProps) {
  return <GameGraph {...props} />;
}
