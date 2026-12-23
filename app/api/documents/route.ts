import { createDocument } from "../../../lib/documents";
import { api } from "../../../lib/handlers";
import { readFile } from "../../../lib/import";
import { limit } from "../../../lib/rate-limit";
import { getUser } from "../../../lib/session";

// Creates an empty document, or one from an uploaded file.
// 303 makes the browser open the next page with GET.
export const POST = api(async (request: Request) => {
  const user = await getUser();
  let Location = "/login";
  if (user) {
    await limit(`create:${user.id}`, 20);
    const file = (await request.formData()).get("file");
    const id = await createDocument(user.id, file instanceof File ? await readFile(file) : {});
    Location = `/documents/${id}`;
  }
  return new Response(null, { status: 303, headers: { Location } });
});
