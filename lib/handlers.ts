import { unstable_rethrow } from "next/navigation";
import { AppError, SERVER_PROBLEM } from "./errors";
import { getUser } from "./session";

// All errors from API routes and form actions end up here.
function describe(error: unknown) {
  unstable_rethrow(error); // Next.js uses errors for redirects
  if (error instanceof AppError) return error;
  console.error(error);
  return new AppError(500, SERVER_PROBLEM);
}

/** Wraps an API route: returns its result, or the error, as JSON. */
export function api<Args extends unknown[]>(run: (...args: Args) => Promise<unknown>) {
  return async (...args: Args) => {
    try {
      const result = await run(...args);
      return result instanceof Response ? result : Response.json(result);
    } catch (thrown) {
      const { status, message } = describe(thrown);
      return Response.json({ error: message }, { status });
    }
  };
}

/** An API route for one document or attachment: checks the sign-in and reads the JSON body. */
export function documentApi(run: (id: string, userId: string, input: any) => Promise<unknown>) {
  return api(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const user = await getUser();
    if (!user) throw new AppError(401, "You are signed out. Sign in again in another tab, then try again here.");
    return run((await params).id, user.id, await request.json().catch(() => null));
  });
}

/** Wraps a form action: returns an error message, or "" when it worked. */
export function formAction<Args extends unknown[]>(run: (...args: Args) => Promise<unknown>) {
  return async (...args: Args) => {
    try {
      await run(...args);
      return "";
    } catch (thrown) {
      return describe(thrown).message;
    }
  };
}
