"use client";

import type { ReactNode, RefObject } from "react";

interface DialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>;
  id: string;
  title: string;
  closeLabel: string;
  wide?: boolean;
  children: ReactNode;
}

export default function Dialog({ dialogRef, id, title, closeLabel, wide = false, children }: DialogProps) {
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={id}
      className={`fixed m-auto w-[calc(100%_-_3rem)] ${wide ? "max-w-md" : "max-w-sm"} rounded border border-zinc-600 bg-black p-5 text-white backdrop:bg-black/70`}
    >
      <div className="mb-4 flex items-center justify-between gap-4 rounded bg-white px-3 py-2 text-black">
        <h2 id={id} className="text-lg font-bold">{title}</h2>
        <form method="dialog">
          <button
            type="submit"
            aria-label={closeLabel}
            className="rounded px-2 py-1 text-xl hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >×</button>
        </form>
      </div>
      {children}
    </dialog>
  );
}
