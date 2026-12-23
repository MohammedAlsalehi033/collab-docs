"use client";

import { removeDocument } from "./actions";

export function DeleteButton({ id, title }: { id: string; title: string }) {
  return (
    <form
      action={removeDocument.bind(null, id)}
      onSubmit={(event) => {
        if (!confirm(`Delete "${title}"? This cannot be undone.`)) event.preventDefault();
      }}
    >
      <button aria-label={`Delete ${title}`}>Delete</button>
    </form>
  );
}
