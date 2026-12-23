"use client";

import { useFormAction } from "../lib/use-form-action";
import { remove } from "./actions";

export function DeleteButton({ id, title }: { id: string; title: string }) {
  const { error, run, pending } = useFormAction(remove.bind(null, id));
  return (
    <form
      action={run}
      onSubmit={(event) => {
        if (!confirm(`Delete "${title}"? This cannot be undone.`)) event.preventDefault();
      }}
    >
      {error && <span role="alert">{error} </span>}
      <button aria-label={`Delete ${title}`} disabled={pending}>
        Delete
      </button>
    </form>
  );
}
