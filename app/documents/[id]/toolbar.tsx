import { type Editor, useEditorState } from "@tiptap/react";

const buttons = [
  { label: "Bold", text: <b>B</b>, active: (e: Editor) => e.isActive("bold"), run: (e: Editor) => e.chain().focus().toggleBold().run() },
  { label: "Italic", text: <i>I</i>, active: (e: Editor) => e.isActive("italic"), run: (e: Editor) => e.chain().focus().toggleItalic().run() },
  { label: "Underline", text: <u>U</u>, active: (e: Editor) => e.isActive("underline"), run: (e: Editor) => e.chain().focus().toggleUnderline().run() },
  ...([1, 2, 3] as const).map((level) => ({
    label: `Heading ${level}`,
    text: `H${level}`,
    active: (e: Editor) => e.isActive("heading", { level }),
    run: (e: Editor) => e.chain().focus().toggleHeading({ level }).run(),
  })),
  { label: "Bulleted list", text: "• List", active: (e: Editor) => e.isActive("bulletList"), run: (e: Editor) => e.chain().focus().toggleBulletList().run() },
  { label: "Numbered list", text: "1. List", active: (e: Editor) => e.isActive("orderedList"), run: (e: Editor) => e.chain().focus().toggleOrderedList().run() },
];

export function Toolbar({ editor }: { editor: Editor }) {
  const active = useEditorState({
    editor,
    selector: ({ editor }) => buttons.map((button) => button.active(editor)),
  });
  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      {buttons.map((button, i) => (
        <button
          key={button.label}
          type="button"
          title={button.label}
          aria-label={button.label}
          aria-pressed={active[i]}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => button.run(editor)}
        >
          {button.text}
        </button>
      ))}
    </div>
  );
}
