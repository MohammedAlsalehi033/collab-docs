import { MarkdownManager } from "@tiptap/markdown";
import { extensions, parseContent } from "./content";
import { AppError } from "./errors";

const MAX_KB = 500;
const FILE_NAME = /^(.*)\.(txt|md)$/i;

export const importRules = { accept: ".txt,.md", hint: `.txt or .md, up to ${MAX_KB} KB` };

// Without GFM, tables and task lists stay as plain text instead of being dropped.
const markdown = new MarkdownManager({ extensions, markedOptions: { gfm: false } });

// The editor has no images, so "![text](url)" becomes the link "[text](url)".
const parseMarkdown = (text: string) => markdown.parse(text.replace(/!(?=\[[^\]]*\]\()/g, ""));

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
  if (!type) throw new AppError(415, "Only .txt and .md files can be imported.");
  if (file.size > MAX_KB * 1024) throw new AppError(413, `Files can be up to ${MAX_KB} KB.`);

  const text = new TextDecoder().decode(await file.arrayBuffer()).replaceAll("\r\n", "\n");
  if (/[\0\uFFFD]/.test(text)) throw new AppError(415, "This file is not readable text (UTF-8).");

  const isMarkdown = type.toLowerCase() === "md" && text.trim();
  return { title, content: parseContent(isMarkdown ? parseMarkdown(text) : plainText(text)) };
}
