"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { addAttachment, removeAttachment } from "../lib/attachments";
import { deleteDocument, shareDocument } from "../lib/documents";
import { AppError } from "../lib/errors";
import { formAction } from "../lib/handlers";
import { verifyPassword } from "../lib/password";
import { limit } from "../lib/rate-limit";
import { createSession, deleteSession, requireUser } from "../lib/session";
import { findUserByEmail } from "../lib/users";

export const login = formAction(async (_error: string, form: FormData) => {
  // Counted by address, not by email, so nobody can lock someone else out of their account.
  await limit(`login:${(await headers()).get("x-forwarded-for")}`, 10);
  const user = await findUserByEmail(form.get("email"));
  if (!user || !(await verifyPassword(String(form.get("password")), user.password))) {
    throw new AppError(401, "This email and password do not match. Check both and try again.");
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

export const attach = formAction(async (id: string, _error: string, form: FormData) => {
  const user = await requireUser();
  await limit(`attach:${user.id}`, 20);
  await addAttachment(id, user.id, form.get("file"));
  revalidatePath(`/documents/${id}`);
});

export const detach = formAction(async (id: string, _error: string, form: FormData) => {
  await removeAttachment(String(form.get("attachment")), (await requireUser()).id);
  revalidatePath(`/documents/${id}`);
});
