import { MarkdownManager } from "@tiptap/markdown";
import { extensions } from "./content";

// Used for import and export, so an exported file can be imported again.
// Without GFM, tables and task lists stay as plain text instead of being dropped.
export const markdown = new MarkdownManager({ extensions, markedOptions: { gfm: false } });
