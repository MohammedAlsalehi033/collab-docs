"use client";

import { EditorContent, type JSONContent } from "@tiptap/react";
import { type ReactNode, useEffect, useRef } from "react";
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
  const titleInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // A new document starts with naming it: typing replaces "Untitled".
    if (!canEdit || title !== "Untitled") return;
    titleInput.current?.focus();
    titleInput.current?.select();
  }, [canEdit]);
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
      {lock && !canEdit && (
        <p className="notice" role="status">
          <span>
            {!lock.mayEdit && "You can read this document but not change it. "}
            {waiting && lock.holder
              ? `Saving ${lock.holder}'s changes...`
              : (lock.mayEdit || lock.holder) &&
                `${lock.holder ?? (lock.takeover ? "The owner" : "Nobody")} is editing.`}
            {handedOver && " Your changes were saved."}
          </span>
          {canAsk && <button onClick={edit}>Edit</button>}
        </p>
      )}
      <h1 className="print-title">{title}</h1>
      <input
        ref={titleInput}
        className="title"
        aria-label="Title"
        value={title}
        maxLength={200}
        readOnly={!canEdit}
        onChange={(event) => rename(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault(); // otherwise Enter also adds a line to the text
          editor?.commands.focus("start");
        }}
      />
      {editor && canEdit && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
    </main>
  );
}
