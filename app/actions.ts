"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "../db";
import { users } from "../db/schema";
import { deleteDocument } from "../lib/documents";
import { verifyPassword } from "../lib/password";
import { createSession, deleteSession, requireUser } from "../lib/session";

export async function login(_error: string, form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user || !(await verifyPassword(password, user.password))) {
    return "Wrong email or password.";
  }
  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

export async function removeDocument(id: string) {
  const user = await requireUser();
  await deleteDocument(id, user.id);
  revalidatePath("/");
}
