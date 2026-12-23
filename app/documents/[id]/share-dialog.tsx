"use client";

import { useRef } from "react";
import { useFormAction } from "../../../lib/use-form-action";
import { share } from "../../actions";

type Person = { name: string; email: string; role: string };

export function ShareDialog({ id, people }: { id: string; people: Person[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { error, email, run, pending } = useFormAction(share.bind(null, id));
  return (
    <>
      <button onClick={() => dialog.current?.showModal()}>Share</button>
      <dialog ref={dialog} aria-label="Share document">
        <h2>Share document</h2>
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
            Add
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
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
                  onChange={(event) => event.target.form?.requestSubmit()}
                >
                  <option value="editor">Editor</option>
                  <option value="viewer">Viewer</option>
                  <option value="none">Remove access</option>
                </select>
              </form>
            </li>
          ))}
        </ul>
        <button onClick={() => dialog.current?.close()}>Done</button>
      </dialog>
    </>
  );
}
