"use client";

// small form that runs a server action with some hidden fields (delete, change role, etc)
export function ActionButton({
  action,
  fields,
  label,
}: {
  action: (formData: FormData) => Promise<void>;
  fields: Record<string, string | number>;
  label: string;
}) {
  return (
    <form
      action={(formData) => {
        void action(formData);
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button type="submit" className="border px-2">
        {label}
      </button>
    </form>
  );
}
