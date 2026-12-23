"use client";

import { EditorContent, type JSONContent } from "@tiptap/react";
import type { ReactNode } from "react";
import { HistoryDialog } from "./history-dialog";
import { Toolbar } from "./toolbar";
import { useDocument } from "./use-document";

type Props = {
  id: string;
  title: string;
  content: JSONContent;
  version: number;
  children: ReactNode;
};

export function DocumentEditor({ id, children, ...initial }: Props) {
  const page = useDocument(id, initial);
  const { editor, title, status, error, lock, handedOver, waiting, rename, edit, leave } = page;
  const canEdit = lock?.canEdit ?? false;
  const canAsk = lock?.mayEdit && !waiting && (lock.isOwner || (!lock.holder && !lock.takeover));
  return (
    <main>
      <header>
        <a
          href="/"
          onClick={(event) => {
            event.preventDefault();
            leave();
          }}
        >
          ← Documents
        </a>
        <span className="muted" role="status">
          {status}
        </span>
        {children}
      </header>
      <div className="actions">
        <button onClick={page.copy}>Make a copy</button>
        {lock?.mayEdit && (
          <HistoryDialog
            versions={page.versions}
            canRestore={canEdit}
            load={page.loadVersions}
            restore={page.restore}
          />
        )}
        <button onClick={page.exportMarkdown}>Export Markdown</button>
        <button onClick={page.exportPdf}>Export PDF</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {lock && !canEdit && (lock.mayEdit || lock.holder) && (
        <p className="notice" role="status">
          <span>
            {waiting && lock.holder
              ? `Saving ${lock.holder}'s changes...`
              : `${lock.holder ?? (lock.takeover ? "The owner" : "Nobody")} is editing.`}
            {handedOver && " Your changes were saved."}
          </span>
          {canAsk && <button onClick={edit}>Edit</button>}
        </p>
      )}
      <h1 className="print-title">{title}</h1>
      <input
        className="title"
        aria-label="Title"
        value={title}
        maxLength={200}
        readOnly={!canEdit}
        onChange={(event) => rename(event.target.value)}
      />
      {editor && canEdit && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
    </main>
  );
}
