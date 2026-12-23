"use client";

import { EditorContent, type JSONContent, useEditor } from "@tiptap/react";
import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { extensions } from "../../../lib/content";
import type { AppError } from "../../../lib/errors";
import { send } from "../../../lib/send";
import { Toolbar } from "./toolbar";

type Props = {
  id: string;
  title: string;
  content: JSONContent;
  version: number;
  canEdit: boolean;
  children: ReactNode;
};

export function DocumentEditor({ id, title, content, version, canEdit, children }: Props) {
  const [status, setStatus] = useState(canEdit ? "Saved" : "View only");
  const latest = useRef({ title, content, version });
  const unsaved = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const queue = useRef(Promise.resolve(true));

  // Saves run one at a time, so each one uses the version from the one before.
  function save() {
    clearTimeout(timer.current);
    queue.current = queue.current.then(async () => {
      if (!unsaved.current) return true;
      unsaved.current = false;
      setStatus("Saving...");
      try {
        const response = await send(`/api/documents/${id}`, {
          method: "PATCH",
          body: JSON.stringify(latest.current),
        });
        latest.current.version = (await response.json()).version;
        setStatus(unsaved.current ? "Unsaved changes" : "Saved");
        return true;
      } catch (thrown) {
        const { status, message } = thrown as AppError;
        const retry = status >= 500;
        unsaved.current = true;
        setStatus(`Not saved. ${retry ? "Trying again..." : message}`);
        clearTimeout(timer.current);
        if (retry) timer.current = setTimeout(save, 5000);
        return false;
      }
    });
    return queue.current;
  }

  function change(changes: { title?: string; content?: JSONContent }) {
    Object.assign(latest.current, changes);
    unsaved.current = true;
    setStatus("Unsaved changes");
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 1000);
  }

  const editor = useEditor({
    extensions,
    content,
    editable: canEdit,
    immediatelyRender: false,
    editorProps: { attributes: { "aria-label": "Document content" } },
    onUpdate: ({ editor }) => change({ content: editor.getJSON() }),
  });

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  async function leave(event: MouseEvent) {
    event.preventDefault();
    await save();
    window.location.href = "/";
  }

  return (
    <main>
      <header>
        <a href="/" onClick={leave}>
          ← Documents
        </a>
        <span className="muted" role="status">
          {status}
        </span>
        {children}
      </header>
      <input
        className="title"
        aria-label="Title"
        defaultValue={title}
        maxLength={200}
        readOnly={!canEdit}
        onChange={(event) => change({ title: event.target.value })}
      />
      {editor && canEdit && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
    </main>
  );
}
