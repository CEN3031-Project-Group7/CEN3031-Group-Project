"use client";

import Dialog from "@/components/Dialog";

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
    <Dialog
      dialogRef={dialogRef}
      id="win-title"
      title="Success!"
      closeLabel="Close win dialog"
    >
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
    </Dialog>
  );
}
