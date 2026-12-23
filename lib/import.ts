import type { JSONContent } from "@tiptap/core";
import { parseContent } from "./content";
import { AppError } from "./errors";
import { markdown } from "./markdown";

const MAX_KB = 500;
const FILE_NAME = /^(.*)\.(txt|md)$/i;

export const importRules = { accept: ".txt,.md", hint: `.txt or .md, up to ${MAX_KB} KB` };

// The editor has no images, so "![text](url)" becomes the link "[text](url)".
const parseMarkdown = (text: string) =>
  dropRepeatedMarks(markdown.parse(text.replace(/!(?=\[[^\]]*\][([])/g, "")));

// A link inside a link, common in README badges, is not allowed. Keeps the outer one.
const dropRepeatedMarks = (node: JSONContent): JSONContent => ({
  ...node,
  marks: node.marks?.filter((mark, i, all) => all.findLastIndex((m) => m.type === mark.type) === i),
  content: node.content?.map(dropRepeatedMarks),
});

const plainText = (text: string) => ({
  type: "doc",
  content: text.split("\n").map((line) => ({
    type: "paragraph",
    content: line ? [{ type: "text", text: line }] : [],
  })),
});

/** Turns an uploaded file into a title and content for a new document. */
export async function readFile(file: File) {
  const [, title, type] = file.name.match(FILE_NAME) ?? [];
  if (!type) throw new AppError(415, `"${file.name}" cannot be imported. Choose a .txt or .md file.`);
  if (file.size > MAX_KB * 1024) {
    throw new AppError(413, `"${file.name}" is too large. Files can be up to ${MAX_KB} KB.`);
  }

  const text = new TextDecoder().decode(await file.arrayBuffer()).replaceAll("\r\n", "\n");
  if (/[\0\uFFFD]/.test(text)) {
    throw new AppError(415, `"${file.name}" is not readable text. Save it as UTF-8 text and try again.`);
  }

  const isMarkdown = type.toLowerCase() === "md" && text.trim();
  const content = isMarkdown ? parseMarkdown(text) : plainText(text);
  return { title, content: parseContent(content.content?.length ? content : plainText("")) };
}
