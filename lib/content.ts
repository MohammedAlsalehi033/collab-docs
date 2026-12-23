import { getSchema, type JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";

// Used by the editor and by the server, so both accept the same formatting.
export const extensions = [StarterKit.configure({ heading: { levels: [1, 2, 3] } })];

const schema = getSchema(extensions);

/** Returns the cleaned document, or null if it is not a valid one. */
export function parseContent(content: unknown): JSONContent | null {
  try {
    const node = schema.nodeFromJSON(content);
    node.check();
    return node.type === schema.topNodeType ? node.toJSON() : null;
  } catch {
    return null;
  }
}
