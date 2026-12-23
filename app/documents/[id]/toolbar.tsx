import { type Editor, useEditorState } from "@tiptap/react";
import type { ReactNode } from "react";

type Button = {
  label: string;
  text: ReactNode;
  keys?: string;
  active?: (e: Editor) => boolean;
  disabled?: (e: Editor) => boolean;
  run: (e: Editor) => unknown;
};

const buttons: Button[] = [
  { label: "Undo", text: "↶", keys: "Z", disabled: (e) => !e.can().undo(), run: (e) => e.chain().focus().undo().run() },
  { label: "Redo", text: "↷", keys: "Shift+Z", disabled: (e) => !e.can().redo(), run: (e) => e.chain().focus().redo().run() },
  { label: "Bold", text: <b>B</b>, keys: "B", active: (e) => e.isActive("bold"), run: (e) => e.chain().focus().toggleBold().run() },
  { label: "Italic", text: <i>I</i>, keys: "I", active: (e) => e.isActive("italic"), run: (e) => e.chain().focus().toggleItalic().run() },
  { label: "Underline", text: <u>U</u>, keys: "U", active: (e) => e.isActive("underline"), run: (e) => e.chain().focus().toggleUnderline().run() },
  {
    label: "Link (select text first)",
    text: "Link",
    active: (e) => e.isActive("link"),
    disabled: (e) => e.state.selection.empty && !e.isActive("link"),
    run: editLink,
  },
  ...([1, 2, 3] as const).map((level) => ({
    label: `Heading ${level}`,
    text: `H${level}`,
    keys: `Alt+${level}`,
    active: (e: Editor) => e.isActive("heading", { level }),
    run: (e: Editor) => e.chain().focus().toggleHeading({ level }).run(),
  })),
  { label: "Bulleted list", text: "• List", keys: "Shift+8", active: (e) => e.isActive("bulletList"), run: (e) => e.chain().focus().toggleBulletList().run() },
  { label: "Numbered list", text: "1. List", keys: "Shift+7", active: (e) => e.isActive("orderedList"), run: (e) => e.chain().focus().toggleOrderedList().run() },
  { label: "Quote", text: "Quote", keys: "Shift+B", active: (e) => e.isActive("blockquote"), run: (e) => e.chain().focus().toggleBlockquote().run() },
];

function editLink(editor: Editor) {
  const address = prompt("Link address (leave empty to remove the link)", editor.getAttributes("link").href);
  if (address === null) return;
  const link = editor.chain().focus().extendMarkRange("link");
  const href = /^[a-z][a-z\d+.-]*:/i.test(address) ? address : `https://${address.trim()}`;
  (address.trim() ? link.setLink({ href }) : link.unsetLink()).run();
}

export function Toolbar({ editor }: { editor: Editor }) {
  const states = useEditorState({
    editor,
    selector: ({ editor }) =>
      buttons.map(({ active, disabled }) => ({
        "aria-pressed": active?.(editor),
        disabled: disabled?.(editor),
      })),
  });
  const mod = /Mac|iP/.test(navigator.platform) ? "Cmd" : "Ctrl";
  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      {buttons.map(({ label, text, keys, run }, i) => (
        <button
          key={label}
          type="button"
          title={keys ? `${label} (${mod}+${keys})` : label}
          aria-label={label}
          {...states[i]}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => run(editor)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
