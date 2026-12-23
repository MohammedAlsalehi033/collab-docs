import { saveDocument } from "../../../../lib/documents";
import { AppError } from "../../../../lib/errors";
import { api } from "../../../../lib/handlers";
import { getUser } from "../../../../lib/session";

export const PATCH = api(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await getUser();
  if (!user) throw new AppError(401, "Please sign in again.");
  const input = await request.json().catch(() => null);
  return saveDocument((await params).id, user.id, input);
});
