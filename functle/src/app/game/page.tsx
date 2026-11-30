import Image from "next/image";
import { AuthLinks } from "@/components/auth-links";
import Game from "@/components/Game";
import { getTodaysPuzzleData } from "@/lib/puzzles";
import { notFound } from "next/navigation";

// Load the current puzzle on each request.
export const dynamic = "force-dynamic";

export default async function GameGraph() {
  const puzzle = await getTodaysPuzzleData();

  if (!puzzle) {
    notFound();
  }
  return (
    <main className="flex min-h-dvh flex-col bg-black px-6 py-4 text-white lg:h-dvh lg:overflow-hidden">

      <header className="relative flex justify-center">
        <div className="absolute right-0 top-0">
          <AuthLinks />
        </div>
        <Image
          src="/functle-logo.png"
          alt="Functle"
          width={490}
          height={198}
          priority
          className="h-auto w-full max-w-md"
        />
      </header>
      <Game
        puzzleId={puzzle.id}
        puzzleDate={puzzle.puzzleDate}
        obstacles={puzzle.obstacles}
        startPoint={puzzle.startPoint}
        endPoint={puzzle.endPoint}
      />
    </main>
  );
}
