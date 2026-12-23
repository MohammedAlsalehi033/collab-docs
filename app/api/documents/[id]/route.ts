import { saveDocument } from "../../../../lib/documents";
import { documentApi } from "../../../../lib/handlers";

export const PATCH = documentApi(saveDocument);
