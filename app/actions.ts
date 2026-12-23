"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deleteDocument, shareDocument } from "../lib/documents";
import { AppError } from "../lib/errors";
import { formAction } from "../lib/handlers";
import { verifyPassword } from "../lib/password";
import { createSession, deleteSession, requireUser } from "../lib/session";
import { findUserByEmail } from "../lib/users";

export const login = formAction(async (_error: string, form: FormData) => {
  const user = await findUserByEmail(form.get("email"));
  if (!user || !(await verifyPassword(String(form.get("password")), user.password))) {
    throw new AppError(401, "Wrong email or password.");
  }
  await createSession(user.id);
  redirect("/");
});

export async function logout() {
  await deleteSession();
  redirect("/login");
}

export const remove = formAction(async (id: string) => {
  await deleteDocument(id, (await requireUser()).id);
  revalidatePath("/");
});

export const share = formAction(async (id: string, _error: string, form: FormData) => {
  await shareDocument(id, (await requireUser()).id, form.get("email"), form.get("role"));
  revalidatePath(`/documents/${id}`);
});
