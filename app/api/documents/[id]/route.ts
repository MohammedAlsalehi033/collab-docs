import { saveDocument } from "../../../../lib/documents";
import { AppError } from "../../../../lib/errors";
import { api } from "../../../../lib/handlers";
import { getUser } from "../../../../lib/session";

const MAX_LENGTH = 1_000_000;

export const PATCH = api(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await getUser();
  if (!user) throw new AppError(401, "Please sign in again.");

  const text = await request.text();
  if (text.length > MAX_LENGTH) throw new AppError(413, "This document is too large.");

  const input = await new Response(text).json().catch(() => null);
  return saveDocument((await params).id, user.id, input);
});
