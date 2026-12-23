import { documentApi } from "../../../../../lib/handlers";
import { syncLock } from "../../../../../lib/lock";

export const POST = documentApi(syncLock);
