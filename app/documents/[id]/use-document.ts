import { type JSONContent, useEditor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";
import { extensions } from "../../../lib/content";
import type { AppError } from "../../../lib/errors";
import type { LockState } from "../../../lib/lock";
import { send } from "../../../lib/send";

const SAVE_AFTER = 1000;
const RETRY_AFTER = 5000;
const CHECK_WHILE_EDITING = 2000;
const CHECK_WHILE_READING = 5000;
const RELEASE_WHEN_IDLE = 2 * 60 * 1000;

type Content = { title: string; content: JSONContent; version: number };

/** Keeps the editor, autosave and edit lock of one document in step with the server. */
export function useDocument(id: string, initial: Content) {
  const [title, setTitle] = useState(initial.title);
  const [status, setStatus] = useState("Opening...");
  const [lock, setLock] = useState<LockState>();
  const [handedOver, setHandedOver] = useState(false);
  const { current: doc } = useRef({
    ...initial,
    unsaved: false,
    wantsEdit: true,
    canEdit: false,
    lastEdit: 0,
    queue: Promise.resolve<unknown>(null),
  });
  const { current: timers } = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const url = `/api/documents/${id}`;

  const editor = useEditor({
    extensions,
    content: initial.content,
    editable: false,
    immediatelyRender: false,
    editorProps: { attributes: { "aria-label": "Document content" } },
    onUpdate: ({ editor }) => change({ content: editor.getJSON() }),
  });

  // Requests run one at a time, so each one sees the version left by the one before.
  function enqueue(task: () => Promise<unknown>) {
    doc.queue = doc.queue.then(() => task());
    return doc.queue;
  }

  function change(changes: { title?: string; content?: JSONContent }) {
    Object.assign(doc, changes, { unsaved: true, lastEdit: Date.now() });
    setStatus("Unsaved changes");
    clearTimeout(timers.save);
    timers.save = setTimeout(() => enqueue(save), SAVE_AFTER);
  }

  async function save() {
    clearTimeout(timers.save);
    if (!doc.unsaved) return true;
    doc.unsaved = false;
    setStatus("Saving...");
    try {
      const { title, content, version } = doc;
      const body = JSON.stringify({ title, content, version });
      doc.version = (await (await send(url, { method: "PATCH", body })).json()).version;
      setStatus(doc.unsaved ? "Unsaved changes" : "Saved");
      return true;
    } catch (thrown) {
      const { status, message } = thrown as AppError;
      const retry = status >= 500 || status === 429;
      doc.unsaved = true;
      setStatus(`Not saved. ${retry ? "Trying again..." : message}`);
      clearTimeout(timers.save);
      if (retry) timers.save = setTimeout(() => enqueue(save), RETRY_AFTER);
      return false;
    }
  }

  async function check(action = doc.wantsEdit ? "edit" : "watch") {
    clearTimeout(timers.check);
    if (document.hidden || !editor) return; // continues when the tab is shown again
    try {
      const body = JSON.stringify({ action, version: doc.version });
      const response = await send(`${url}/lock`, { method: "POST", body });
      const next: LockState = await response.json();

      if (next.document && !doc.unsaved) {
        const { title, content } = Object.assign(doc, next.document);
        setTitle(title);
        const show = editor.chain().setMeta("addToHistory", false);
        show.setContent(content, { emitUpdate: false }).run();
      }
      if (next.canEdit && !doc.canEdit) doc.lastEdit = Date.now();
      if (!next.canEdit && !next.isOwner) doc.wantsEdit = false; // the owner waits for the lock
      doc.canEdit = next.canEdit;
      editor.setEditable(next.canEdit, false);
      setLock(next);
      if (!doc.unsaved) setStatus(next.canEdit ? "Saved" : "Read only");

      const isIdle = Date.now() - doc.lastEdit > RELEASE_WHEN_IDLE;
      if (next.canEdit && (next.takeover || isIdle)) {
        editor.setEditable(false, false);
        if (await save()) {
          doc.wantsEdit = false;
          setHandedOver(next.takeover);
          return check("release");
        }
      }
    } catch (thrown) {
      // Signed out, deleted or no longer shared: reloading shows the right page.
      const { status } = thrown as AppError;
      if ((status === 401 || status === 404) && !doc.unsaved) return window.location.reload();
    }
    timers.check = setTimeout(
      () => enqueue(check),
      doc.wantsEdit ? CHECK_WHILE_EDITING : CHECK_WHILE_READING,
    );
  }

  useEffect(() => {
    if (!editor) return;
    const resume = () => enqueue(check);
    const warn = (event: BeforeUnloadEvent) => {
      if (doc.unsaved) event.preventDefault();
    };
    const release = () => {
      const body = JSON.stringify({ action: "release", version: doc.version });
      if (doc.canEdit) navigator.sendBeacon(`${url}/lock`, body);
    };
    resume();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("beforeunload", warn);
    window.addEventListener("pagehide", release);
    return () => {
      clearTimeout(timers.check);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("pagehide", release);
    };
  }, [editor]);

  return {
    editor,
    title,
    status,
    lock,
    handedOver,
    waiting: doc.wantsEdit,
    rename(title: string) {
      setTitle(title);
      change({ title });
    },
    edit() {
      doc.wantsEdit = true;
      setHandedOver(false);
      enqueue(check);
    },
    async leave() {
      await enqueue(save);
      window.location.href = "/";
    },
  };
}
