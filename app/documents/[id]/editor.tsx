"use client";

import { EditorContent, type JSONContent } from "@tiptap/react";
import type { ReactNode } from "react";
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
  const { editor, title, status, lock, handedOver, waiting, rename, edit, leave } = useDocument(
    id,
    initial,
  );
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
