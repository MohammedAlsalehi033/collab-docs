"use client";

import { useFormAction } from "../../../lib/use-form-action";
import { share } from "../../actions";
import { Dialog } from "./dialog";

type Person = { name: string; email: string; role: string };

export function ShareDialog({ id, people }: { id: string; people: Person[] }) {
  const { error, email, run, pending } = useFormAction(share.bind(null, id));
  return (
    <Dialog button="Share" title="Share document">
      <form action={run}>
        <input
          name="email"
          type="email"
          placeholder="Email"
          aria-label="Email"
          defaultValue={email}
          required
        />
        <select name="role" aria-label="Role">
          <option value="editor">Editor</option>
          <option value="viewer">Viewer</option>
        </select>
        <button className="primary" disabled={pending}>
          {pending ? "Saving..." : "Add"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {!people.length && <p className="muted">Only you can open this document.</p>}
      <ul className="rows">
        {people.map(({ name, email, role }) => (
          <li key={email + role}>
            <span>
              {name} <span className="muted">{email}</span>
            </span>
            <form action={run}>
              <input type="hidden" name="email" value={email} />
              <select
                name="role"
                aria-label={`Role for ${name}`}
                defaultValue={role}
                onChange={({ target }) => {
                  if (target.value !== "none" || confirm(`Remove access for ${name}?`)) {
                    target.form?.requestSubmit();
                  } else target.value = role;
                }}
              >
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
                <option value="none">Remove access</option>
              </select>
            </form>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
