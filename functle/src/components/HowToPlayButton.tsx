"use client";

import { useRef } from "react";

export default function HowToPlayButton() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        aria-label="How to play"
        title="How to play"
        onClick={() => dialogRef.current?.showModal()}
        className="flex size-9 items-center justify-center rounded border border-zinc-300 bg-white text-black hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4" />
          <path d="M12 16.5h.01" />
        </svg>
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="how-to-play-title"
        className="fixed m-auto w-[calc(100%_-_3rem)] max-w-md rounded border border-zinc-700 bg-zinc-900 p-5 text-white backdrop:bg-black/70"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="how-to-play-title" className="text-lg font-semibold">How to play</h2>
          <form method="dialog">
            <button
              type="submit"
              aria-label="Close how to play"
              className="rounded bg-white px-2 py-1 text-xl text-black hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              ×
            </button>
          </form>
        </div>
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-6">
          <li>Connect the green start point to the blue end point with a function.</li>
          <li>Type your expression or use the calculator buttons. Enter just the expression, such as <code>x^2</code> or <code>sin(x)</code>.</li>
          <li>Click Enter or press the Enter key to draw your curve and check whether it reaches both points.</li>
          <li>Try to find a shorter path. Distance measures the curve between the two points’ x-coordinates.</li>
          <li>Log in to save your attempts, and open the leaderboard to compare distances.</li>
        </ol>
      </dialog>
    </>
  );
}
