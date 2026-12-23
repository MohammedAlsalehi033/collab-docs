import { getSchema, type JSONContent } from "@tiptap/core";
import Code from "@tiptap/extension-code";
import CodeBlock from "@tiptap/extension-code-block";
import Paragraph from "@tiptap/extension-paragraph";
import StarterKit from "@tiptap/starter-kit";
import { AppError } from "./errors";

// Used by the editor and by the server, so both accept the same formatting.
export const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    code: false,
    codeBlock: false,
    paragraph: false,
  }),
  Paragraph.extend({
    // Text such as "# 1" or "- a" must not turn into a heading or list in Markdown.
    renderMarkdown(...args) {
      return this.parent!(...args)
        .replace(/^([ \t]*)(?=(#{1,6}|[-+])(\s|$)|(-+|=+)[ \t]*$)/gm, "$1\\")
        .replace(/^([ \t]*\d+)(?=[.)](\s|$))/gm, "$1\\");
    },
  }),
  Code.extend({ excludes: "" }), // lets code also be bold or a link
  CodeBlock.extend({
    // The default drops code blocks whose fence is indented.
    parseMarkdown: ({ lang, text }, { createNode, createTextNode }) =>
      createNode("codeBlock", { language: lang || null }, text ? [createTextNode(text)] : []),
    // The fence must be longer than any backticks inside the code.
    renderMarkdown: ({ attrs, content = [] }, { renderChildren }) => {
      const code = renderChildren(content);
      const longest = Math.max(2, ...(code.match(/`+/g) ?? []).map((ticks) => ticks.length));
      const fence = "`".repeat(longest + 1);
      return `${fence}${attrs?.language ?? ""}\n${code}\n${fence}`;
    },
  }),
];

const MAX_LENGTH = 2_000_000;
const schema = getSchema(extensions);

/** Every document is checked here before it is stored. */
export function parseContent(content: unknown): JSONContent {
  if ((JSON.stringify(content)?.length ?? 0) > MAX_LENGTH) {
    throw new AppError(413, "This document is too large to save. Split it into smaller documents.");
  }
  try {
    const node = schema.nodeFromJSON(content);
    node.check();
    if (node.type === schema.topNodeType) return node.toJSON();
  } catch {}
  throw new AppError(400, "This document contains something the editor does not support.");
}
