"use client";

import { useActionState, useRef } from "react";
import { attach, detach } from "../../actions";

type Props = {
  id: string;
  attachments: { id: string; name: string; size: number }[];
  canChange: boolean;
  maxMb: number;
};

export function AttachmentsDialog({ id, attachments, canChange, maxMb }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, change, pending] = useActionState(async (error: string, form: FormData) => {
    if (form.has("attachment")) return detach(id, error, form);
    // Checked here too, because the server cuts off large requests without a clear message.
    const isTooBig = (form.get("file") as File).size > maxMb * 1024 * 1024;
    return isTooBig ? `Files can be up to ${maxMb} MB.` : attach(id, error, form);
  }, "");
  return (
    <>
      <button onClick={() => dialog.current?.showModal()}>Attachments ({attachments.length})</button>
      <dialog ref={dialog} aria-label="Attachments">
        <h2>Attachments</h2>
        {canChange && (
          <form action={change}>
            <input name="file" type="file" aria-label={`File, up to ${maxMb} MB`} required />
            <button className="primary" disabled={pending}>
              {pending ? "Working..." : "Add"}
            </button>
          </form>
        )}
        {error && <p role="alert">{error}</p>}
        {!attachments.length && <p className="muted">No attachments yet.</p>}
        <ul className="rows">
          {attachments.map((file) => (
            <li key={file.id}>
              <span>
                <a href={`/api/attachments/${file.id}`} download={file.name}>
                  {file.name}
                </a>{" "}
                <span className="muted">{Math.ceil(file.size / 1024)} KB</span>
              </span>
              {canChange && (
                <form
                  action={change}
                  onSubmit={(event) => {
                    if (!confirm(`Remove "${file.name}"?`)) event.preventDefault();
                  }}
                >
                  <input type="hidden" name="attachment" value={file.id} />
                  <button aria-label={`Remove ${file.name}`} disabled={pending}>
                    Remove
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <button onClick={() => dialog.current?.close()}>Done</button>
      </dialog>
    </>
  );
}
