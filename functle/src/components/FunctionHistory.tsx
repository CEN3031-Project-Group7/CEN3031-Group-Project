"use client";

interface FunctionHistoryProps {
  entries: { expression: string; valid: boolean }[];
}

export default function FunctionHistory({ entries }: FunctionHistoryProps) {
  return (
    <section aria-label="Function history" className="absolute left-[5%] top-[calc(95%+0.75rem)] w-[90%] bg-black text-left text-white">
      <h2 className="mb-2 rounded bg-white px-3 py-2 text-xs font-bold text-black">Function history</h2>
      {entries.length === 0 ? (
        <div className="h-60" aria-hidden="true" />
      ) : (
      <ol aria-label="Submitted functions" tabIndex={0} className="max-h-60 divide-y divide-zinc-800 overflow-y-auto">
        {entries.map((entry, index) => (
          <li key={entry.expression} className="flex items-start gap-3 py-2">
            <span className="shrink-0 pt-0.5 font-sans text-xs text-zinc-500">
              {String(entries.length - index).padStart(2, "0")}
            </span>
            <p className="min-w-0 break-all font-sans text-sm">f(x) = {entry.expression}</p>
            {!entry.valid && <span className="shrink-0 text-xs text-red-400">Invalid expression</span>}
          </li>
        ))}
      </ol>
      )}
    </section>
  );
}
