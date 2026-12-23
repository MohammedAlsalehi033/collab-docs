import { useRef } from "react";
import type { listVersions } from "../../../lib/documents";

export type Version = Awaited<ReturnType<typeof listVersions>>[number];

type Props = {
  versions: Version[];
  canRestore: boolean;
  load: () => Promise<unknown>;
  restore: (version: number) => void;
};

export function HistoryDialog({ versions, canRestore, load, restore }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button onClick={async () => (await load()) && dialog.current?.showModal()}>History</button>
      <dialog ref={dialog} aria-label="Version history">
        <h2>Version history</h2>
        <ul className="rows">
          {versions.map(({ version, title, name, savedAt }, i) => (
            <li key={version}>
              <span>
                {title}{" "}
                <span className="muted">
                  {name} · {new Date(savedAt).toLocaleString()}
                </span>
              </span>
              {i === 0 && <span className="muted">Current</span>}
              {i > 0 && canRestore && (
                <button
                  onClick={() => {
                    dialog.current?.close();
                    restore(version);
                  }}
                >
                  Restore
                </button>
              )}
            </li>
          ))}
        </ul>
        <button onClick={() => dialog.current?.close()}>Done</button>
      </dialog>
    </>
  );
}
