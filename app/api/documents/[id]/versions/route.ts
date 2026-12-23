import { documentApi } from "../../../../../lib/handlers";
import { limit } from "../../../../../lib/rate-limit";
import { listVersions, restoreVersion } from "../../../../../lib/documents";

export const GET = documentApi(listVersions);

export const POST = documentApi(async (id, userId, input) => {
  await limit(`save:${userId}`, 120);
  return restoreVersion(id, userId, input);
});
