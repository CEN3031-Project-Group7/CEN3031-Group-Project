"use client";

import { useActionState, useState } from "react";
import { checkSolution } from "@/lib/puzzle-check";
import { parseCircles } from "@/lib/puzzle-input";
import { type AdminState, savePuzzle } from "./actions";
import { PuzzlePreview } from "./puzzle-preview";

const input = "block w-full border bg-transparent p-2";

export type PuzzleFormValues = {
  id?: number;
  puzzleDate: string;
  startX: string;
  startY: string;
  endX: string;
  endY: string;
  circles: string;
};

function num(s: string) {
  return s.trim() === "" ? NaN : Number(s);
}

function nextDay(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

// used to create a new puzzle and to edit a future one (when initial.id is set)
export function PuzzleForm({ initial }: { initial: PuzzleFormValues }) {
  const editing = initial.id !== undefined;
  const [values, setValues] = useState(initial);
  const [solution, setSolution] = useState("");

  const [state, formAction, pending] = useActionState(
    async (prev: AdminState, formData: FormData) => {
      const result = await savePuzzle(prev, formData);
      // clear the form after creating, and move to the next day
      if (!editing && result?.message) {
        setValues((v) => ({ ...initial, puzzleDate: nextDay(v.puzzleDate) }));
        setSolution("");
      }
      return result;
    },
    undefined,
  );

  const set = (key: keyof PuzzleFormValues) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
  };

  const start = { x: num(values.startX), y: num(values.startY) };
  const end = { x: num(values.endX), y: num(values.endY) };
  const hasStart = Number.isFinite(start.x) && Number.isFinite(start.y);
  const hasEnd = Number.isFinite(end.x) && Number.isFinite(end.y);

  const parsed = parseCircles(values.circles);
  const circles = typeof parsed === "string" ? [] : parsed;

  const check =
    solution.trim() && hasStart && hasEnd && end.x > start.x && typeof parsed !== "string"
      ? checkSolution(solution, { startX: start.x, startY: start.y, endX: end.x, endY: end.y, circles })
      : null;

  return (
    <div className="flex flex-col gap-6 md:flex-row">
      <form action={formAction} className="flex flex-1 flex-col gap-4">
        {editing && <input type="hidden" name="id" value={initial.id} />}
        <label>
          Date (UTC)
          <input className={input} name="puzzle_date" type="date" value={values.puzzleDate} onChange={set("puzzleDate")} required />
        </label>

        <div className="grid grid-cols-2 gap-4">
          <label>
            Start x
            <input className={input} name="start_x" type="number" step="any" value={values.startX} onChange={set("startX")} required />
          </label>
          <label>
            Start y
            <input className={input} name="start_y" type="number" step="any" value={values.startY} onChange={set("startY")} required />
          </label>
          <label>
            End x
            <input className={input} name="end_x" type="number" step="any" value={values.endX} onChange={set("endX")} required />
          </label>
          <label>
            End y
            <input className={input} name="end_y" type="number" step="any" value={values.endY} onChange={set("endY")} required />
          </label>
        </div>

        <label>
          Circles, one per line: x, y, radius
          <textarea
            className={`${input} font-mono`}
            name="circles"
            rows={5}
            placeholder={"10, 0, 4\n30, 0, 4"}
            value={values.circles}
            onChange={set("circles")}
          />
        </label>
        {typeof parsed === "string" && values.circles.trim() && <p className="text-sm text-rose-400">{parsed}</p>}

        <label>
          Test a solution (not saved)
          <input
            className={`${input} font-mono`}
            value={solution}
            onChange={(e) => {
              setSolution(e.target.value);
            }}
            placeholder="10*sin(pi*x/20)"
            autoComplete="off"
          />
        </label>
        {check && (
          <p className={`text-sm ${check.ok ? "text-green-400" : "text-rose-400"}`}>
            {check.ok ? "Works, this puzzle can be solved." : check.reason}
          </p>
        )}

        <p className="text-sm opacity-70">Graph goes from x -10 to 50 and y -30 to 30.</p>

        {state?.error && <p role="alert">{state.error}</p>}
        {state?.message && <p role="status">{state.message}</p>}

        <button type="submit" className="self-start border p-2" disabled={pending}>
          {pending ? "Saving..." : editing ? "Save changes" : "Create puzzle"}
        </button>
      </form>

      <div className="flex-1">
        <PuzzlePreview start={hasStart ? start : null} end={hasEnd ? end : null} circles={circles} expr={solution} />
        <p className="mt-2 text-sm opacity-70">green = start, yellow = end, blue = your test function</p>
      </div>
    </div>
  );
}
