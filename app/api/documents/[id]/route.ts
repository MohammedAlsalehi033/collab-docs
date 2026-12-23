import { saveDocument } from "../../../../lib/documents";
import { getUser } from "../../../../lib/session";

const MAX_LENGTH = 1_000_000;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const text = await request.text();
  if (text.length > MAX_LENGTH) {
    return Response.json({ error: "This document is too large." }, { status: 413 });
  }
  let input;
  try {
    input = JSON.parse(text);
  } catch {
    return Response.json({ error: "This document is not valid." }, { status: 400 });
  }

  const { status, ...body } = await saveDocument((await params).id, user.id, input);
  return Response.json(body, { status });
}
