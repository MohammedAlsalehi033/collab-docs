import type { JSONContent } from "@tiptap/core";
import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "../db";
import { documents, users } from "../db/schema";
import { requireRole } from "./access";

// One person edits at a time. The holder's page checks in every few seconds, and the lock
// expires if it stops. The owner can ask for the lock: the holder's page then saves and
// releases it, or loses it after 10 seconds without an answer.
const { ownerId, lockHolderId, lockExpiresAt, takeoverRequestedAt } = documents;
const takeoverIsOld = sql`(${takeoverRequestedAt} < now() - interval '10 seconds')`;

/** Matches a document whose lock this user has, or can take now. */
export const canHold = (userId: string) => sql`(
  ${lockHolderId} = ${userId}
  or (${ownerId} = ${userId} and ${takeoverIsOld})
  or ((${lockHolderId} is null or ${lockExpiresAt} < now())
    and (${ownerId} = ${userId} or ${takeoverRequestedAt} is null or ${takeoverIsOld}))
)`;

/** The changes that take or renew the lock. A new holder starts without a takeover request. */
export const hold = (userId: string) => ({
  lockHolderId: userId,
  lockExpiresAt: sql`now() + interval '15 seconds'`,
  takeoverRequestedAt: sql`case when ${lockHolderId} = ${userId} then ${takeoverRequestedAt} end`,
});

type LockInput = { action?: "edit" | "watch" | "release"; version?: number } | null;

export type LockState = {
  isOwner: boolean;
  mayEdit: boolean;
  canEdit: boolean;
  holder: string | null;
  takeover: boolean;
  document?: { title: string; content: JSONContent; version: number };
};

/** Takes, renews or releases the lock, then reports its state and any newer content. */
export async function syncLock(id: string, userId: string, input: LockInput): Promise<LockState> {
  const { role } = await requireRole(id, userId, "owner", "editor", "viewer");
  const isOwner = role === "owner";
  const mayEdit = role !== "viewer";
  const thisDocument = eq(documents.id, id);

  if (input?.action === "edit" && mayEdit) {
    const held = await db
      .update(documents)
      .set(hold(userId))
      .where(and(thisDocument, canHold(userId)))
      .returning({ id: documents.id });
    if (!held.length && isOwner) {
      await db
        .update(documents)
        .set({ takeoverRequestedAt: sql`coalesce(${takeoverRequestedAt}, now())` })
        .where(thisDocument);
    }
  } else if (input?.action === "release") {
    await db
      .update(documents)
      .set({ lockHolderId: null })
      .where(and(thisDocument, eq(lockHolderId, userId)));
  }

  const [{ document, holder, takeover }] = await db
    .select({
      document: documents,
      holder: users,
      takeover: sql<boolean>`${takeoverRequestedAt} is not null and not ${takeoverIsOld}`,
    })
    .from(documents)
    .leftJoin(users, and(eq(users.id, lockHolderId), gt(lockExpiresAt, sql`now()`)))
    .where(thisDocument);
  const { title, content, version } = document;
  return {
    isOwner,
    mayEdit,
    canEdit: mayEdit && holder?.id === userId,
    holder: holder?.name ?? null,
    takeover,
    document:
      version === input?.version ? undefined : { title, content: content as JSONContent, version },
  };
}
