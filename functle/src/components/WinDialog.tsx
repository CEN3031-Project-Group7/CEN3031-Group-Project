"use client";

import { useEffect, useRef } from "react";

export default function WinDialog({ result }: {
  result: { expression: string; distance: number } | null;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (result && !dialogRef.current?.open) {
      dialogRef.current?.showModal();
    }
  }, [result]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="win-title"
      className="fixed m-auto w-[calc(100%_-_3rem)] max-w-sm rounded border border-zinc-600 bg-black p-5 text-white backdrop:bg-black/70"
    >
      <div className="mb-5 flex items-center justify-between gap-4 rounded bg-white px-3 py-2 text-black">
        <h2 id="win-title" className="text-lg font-bold">Success!</h2>
        <form method="dialog">
          <button
            type="submit"
            aria-label="Close win dialog"
            className="rounded px-2 py-1 text-xl hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >×</button>
        </form>
      </div>
      {result && (
        <div className="space-y-4">
          <p className="break-all">f(x) = {result.expression}</p>
          <div>
            <p className="text-sm">Path distance</p>
            <p className="text-2xl font-semibold tabular-nums">{result.distance.toFixed(2)} units</p>
          </div>
          <form method="dialog">
            <button type="submit" className="rounded bg-white px-4 py-2 font-medium text-black hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              Keep playing
            </button>
          </form>
        </div>
      )}
    </dialog>
  );
}
