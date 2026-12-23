import { unstable_rethrow } from "next/navigation";
import { useActionState } from "react";
import { NO_CONNECTION } from "./errors";

type FormAction = (error: string, form: FormData) => Promise<string>;

/** Runs a form action. A lost connection becomes a message instead of replacing the page. */
export function useFormAction(action: FormAction) {
  const [{ error, email }, run, pending] = useActionState(
    async (last: { error: string; email: string }, form: FormData) => {
      const error = await action(last.error, form).catch((thrown) => {
        unstable_rethrow(thrown); // Next.js uses errors for redirects
        return NO_CONNECTION;
      });
      // React empties the form, so the email is kept here for the next try.
      return { error, email: error && String(form.get("email") ?? "") };
    },
    { error: "", email: "" },
  );
  return { error, email, run, pending };
}
