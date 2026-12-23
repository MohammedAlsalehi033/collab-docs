import { saveDocument } from "../../../../lib/documents";
import { documentApi } from "../../../../lib/handlers";
import { limit } from "../../../../lib/rate-limit";

export const PATCH = documentApi(async (id, userId, input) => {
  await limit(`save:${userId}`, 120);
  return saveDocument(id, userId, input);
});
