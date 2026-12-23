import { downloadAttachment } from "../../../../lib/attachments";
import { documentApi } from "../../../../lib/handlers";

export const GET = documentApi(downloadAttachment);
