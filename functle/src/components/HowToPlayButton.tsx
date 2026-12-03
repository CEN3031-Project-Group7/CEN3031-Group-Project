"use client";

import Dialog from "@/components/Dialog";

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
      <Dialog
        dialogRef={dialogRef}
        id="how-to-play-title"
        title="How to play"
        closeLabel="Close how to play"
        wide
      >
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-6">
          <li>Write a function that connects the green start point to the blue winning point without touching an obstacle.</li>
          <li>Type an expression, such as <code>x^2</code> or <code>sin(x)</code>, or use the keypad.</li>
          <li>Press Enter to plot it. A trophy marks a successful function.</li>
          <li>Shorter paths between the start and winning points rank higher. Your distance appears in function history.</li>
          <li>Log in to save attempts to the leaderboard.</li>
        </ol>
      </Dialog>
    </>
  );
}
