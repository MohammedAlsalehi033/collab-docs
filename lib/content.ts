import { getSchema, type JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { AppError } from "./errors";

// Used by the editor and by the server, so both accept the same formatting.
export const extensions = [StarterKit.configure({ heading: { levels: [1, 2, 3] } })];

const MAX_LENGTH = 2_000_000;
const schema = getSchema(extensions);

/** Every document is checked here before it is stored. */
export function parseContent(content: unknown): JSONContent {
  if ((JSON.stringify(content)?.length ?? 0) > MAX_LENGTH) {
    throw new AppError(413, "This document is too large.");
  }
  try {
    const node = schema.nodeFromJSON(content);
    node.check();
    if (node.type === schema.topNodeType) return node.toJSON();
  } catch {}
  throw new AppError(400, "This document is not valid.");
}
