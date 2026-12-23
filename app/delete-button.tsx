"use client";

import { useActionState } from "react";
import { remove } from "./actions";

export function DeleteButton({ id, title }: { id: string; title: string }) {
  const [error, action, pending] = useActionState(remove.bind(null, id), "");
  return (
    <form
      action={action}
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
