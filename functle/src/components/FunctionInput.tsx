"use client";

import { useRef, useState } from "react";

const keys = ["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "x", "+", "(", ")", "^", "sqrt("];
const scientificKeys = [
  { label: "sin", value: "sin(" },
  { label: "cos", value: "cos(" },
  { label: "tan", value: "tan(" },
  { label: "abs", value: "abs(" },
  { label: "log", value: "log(", title: "Natural logarithm" },
  { label: "exp", value: "exp(" },
  { label: "π", value: "pi" },
  { label: "e", value: "e" },
];

// added to allow for the expression to be submitted when the user presses the Enter key
interface FunctionInputProps {
  onSubmit: (expression: string) => void;
}

export default function FunctionInput({ onSubmit }: FunctionInputProps) {
  const [expression, setExpression] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function edit(value: string, backspace = false) {
    const input = inputRef.current;
    if (!input) return;

    const end = input.selectionEnd ?? expression.length;
    const selectionStart = input.selectionStart ?? end;
    const start = backspace && selectionStart === end
      ? Math.max(0, selectionStart - 1)
      : selectionStart;

    setExpression(expression.slice(0, start) + value + expression.slice(end));
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + value.length, start + value.length);
    });
  }


  const buttonClass = "rounded border border-zinc-300 bg-white p-3 font-sans text-black hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

  return (
    <form
      aria-label="Function calculator"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(expression);
      }}
      className="w-full max-w-sm space-y-4 justify-self-center lg:max-h-full lg:overflow-y-auto lg:p-1 lg:justify-self-end"
    >
      <label htmlFor="function-expression" className="block font-sans">
        f(x) =
      </label>
      <div className="relative">
      <input
        ref={inputRef}
        id="function-expression"
        type="text"
        aria-label="Function"
        placeholder="Enter a function"
        autoComplete="off"
        spellCheck={false}
        value={expression}
        onChange={(event) => setExpression(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
  }}
        className="w-full rounded border border-zinc-400 bg-transparent p-3 pr-24 font-sans"
      />
      <button
        type="submit"
        className="absolute inset-y-1 right-1 rounded bg-white px-3 font-sans text-black hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Enter
      </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className={buttonClass}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setExpression("");
            inputRef.current?.focus();
          }}
        >
          Clear
        </button>
        <button
          type="button"
          className={buttonClass}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => edit("", true)}
        >
          Backspace
        </button>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {keys.map((key) => (
          <button
            key={key}
            type="button"
            className={buttonClass}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => edit(key)}
          >
            {key}
          </button>
        ))}
      </div>
      <div aria-label="Scientific functions" className="grid grid-cols-4 gap-2">
        {scientificKeys.map(({ label, value, title }) => (
          <button
            key={label}
            type="button"
            title={title}
            className={buttonClass}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => edit(value)}
          >
            {label}
          </button>
        ))}
      </div>
      
    </form>
  );
}
