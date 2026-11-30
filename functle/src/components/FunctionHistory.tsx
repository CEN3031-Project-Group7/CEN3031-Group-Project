"use client";

export interface HistoryEntry {
  expression: string;
  valid: boolean;
  distance: number | null;
}

interface FunctionHistoryProps {
  entries: HistoryEntry[];
}

export default function FunctionHistory({ entries }: FunctionHistoryProps) {
  return (
    <section aria-label="Function history" className="absolute left-[5%] top-[calc(95%+0.75rem)] w-[90%] bg-black text-left text-white">
      <h2 className="mb-2 rounded bg-white px-3 py-2 text-sm font-bold text-black">Function history</h2>
      {entries.length === 0 ? (
        <div className="h-60" aria-hidden="true" />
      ) : (
        <ol aria-label="Submitted functions" tabIndex={0} className="history-scrollbar max-h-60 divide-y divide-zinc-800 overflow-y-auto pr-3">
          {entries.map((entry, index) => (
            <li key={entry.expression} className="flex items-start gap-3 py-2">
              <span className="shrink-0 pt-0.5 text-xs tabular-nums text-zinc-500">
                {String(entries.length - index).padStart(2, "0")}
              </span>
              <p className="min-w-0 break-all font-sans text-sm">f(x) = {entry.expression}</p>
              {entry.distance !== null && (
                <span className="ml-auto shrink-0 text-sm tabular-nums text-white">
                  <span className="sr-only">Path Distance: </span>{entry.distance.toFixed(2)} units
                </span>
              )}
              {entry.distance !== null && (
                <svg
                  role="img"
                  aria-label="Successful function"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="mt-0.5 size-4 shrink-0 text-white"
                >
                  <path d="M8 3h8v6a4 4 0 0 1-8 0V3Z" />
                  <path d="M8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 13v5m-4 3h8m-6-3h4v3h-4z" />
                </svg>
              )}
              {!entry.valid && <span className="shrink-0 text-xs text-red-400">Invalid expression</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
