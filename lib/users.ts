import { eq } from "drizzle-orm";
import { db } from "../db";
import { users } from "../db/schema";

export async function findUserByEmail(email: unknown) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, String(email).trim().toLowerCase()));
  return user;
}
