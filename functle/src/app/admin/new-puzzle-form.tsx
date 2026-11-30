"use client";

import { useActionState } from "react";
import { createPuzzle } from "./actions";

const input = "block w-full border bg-transparent p-2";

export function NewPuzzleForm({ defaultDate }: { defaultDate: string }) {
  const [state, formAction, pending] = useActionState(createPuzzle, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label>
        Date (UTC)
        <input className={input} name="puzzle_date" type="date" defaultValue={defaultDate} required />
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label>
          Start x
          <input className={input} name="start_x" type="number" step="any" required />
        </label>
        <label>
          Start y
          <input className={input} name="start_y" type="number" step="any" required />
        </label>
        <label>
          End x
          <input className={input} name="end_x" type="number" step="any" required />
        </label>
        <label>
          End y
          <input className={input} name="end_y" type="number" step="any" required />
        </label>
      </div>

      <label>
        Circles, one per line: x, y, radius
        <textarea className={`${input} font-mono`} name="circles" rows={5} placeholder={"10, 0, 4\n30, 0, 4"} />
      </label>

      <p className="text-sm opacity-70">Graph goes from x -10 to 50 and y -30 to 30.</p>

      {state?.error && <p role="alert">{state.error}</p>}
      {state?.message && <p role="status">{state.message}</p>}

      <button type="submit" className="self-start border p-2" disabled={pending}>
        {pending ? "Creating..." : "Create puzzle"}
      </button>
    </form>
  );
}
