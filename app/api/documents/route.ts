import { createDocument } from "../../../lib/documents";
import { api } from "../../../lib/handlers";
import { getUser } from "../../../lib/session";

// Posted by a plain form. 303 makes the browser open the next page with GET.
export const POST = api(async () => {
  const user = await getUser();
  const Location = user ? `/documents/${await createDocument(user.id)}` : "/login";
  return new Response(null, { status: 303, headers: { Location } });
});
