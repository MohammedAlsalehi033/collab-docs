import { unstable_rethrow } from "next/navigation";
import { AppError } from "./errors";

// All errors from API routes and form actions end up here.
function describe(error: unknown) {
  unstable_rethrow(error); // Next.js uses errors for redirects
  if (error instanceof AppError) return error;
  console.error(error);
  return new AppError(500, "Something went wrong. Please try again.");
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
