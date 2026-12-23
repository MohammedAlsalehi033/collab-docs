import type { listVersions } from "../../../lib/documents";
import { Dialog } from "./dialog";

export type Version = Awaited<ReturnType<typeof listVersions>>[number];

type Props = {
  versions: Version[];
  canRestore: boolean;
  load: () => Promise<unknown>;
  restore: (version: number) => void;
};

export function HistoryDialog({ versions, canRestore, load, restore }: Props) {
  return (
    <Dialog button="History" title="Version history" beforeOpen={load}>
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
              <form method="dialog">
                <button onClick={() => restore(version)}>Restore</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
