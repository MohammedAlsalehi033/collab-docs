import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../db";
import { documentShares, documents, users } from "../db/schema";
import { parseContent } from "./content";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function createDocument(ownerId: string) {
  const [document] = await db
    .insert(documents)
    .values({ ownerId })
    .returning({ id: documents.id });
  return document.id;
}

export function listOwned(userId: string) {
  return db
    .select({ id: documents.id, title: documents.title, updatedAt: documents.updatedAt })
    .from(documents)
    .where(eq(documents.ownerId, userId))
    .orderBy(desc(documents.updatedAt));
}

export function listShared(userId: string) {
  return db
    .select({
      id: documents.id,
      title: documents.title,
      updatedAt: documents.updatedAt,
      owner: users.name,
      role: documentShares.role,
    })
    .from(documentShares)
    .innerJoin(documents, eq(documents.id, documentShares.documentId))
    .innerJoin(users, eq(users.id, documents.ownerId))
    .where(eq(documentShares.userId, userId))
    .orderBy(desc(documents.updatedAt));
}

/** Returns the document with the user's role, or null if they have no access. */
export async function findDocument(id: string, userId: string) {
  if (!UUID.test(id)) return null;
  const [row] = await db
    .select({ document: documents, sharedRole: documentShares.role })
    .from(documents)
    .leftJoin(
      documentShares,
      and(eq(documentShares.documentId, documents.id), eq(documentShares.userId, userId)),
    )
    .where(eq(documents.id, id));
  if (!row) return null;
  const role = row.document.ownerId === userId ? ("owner" as const) : row.sharedRole;
  return role && { ...row.document, role };
}

type SaveInput = { title?: unknown; content?: unknown; version?: unknown };

export async function saveDocument(id: string, userId: string, input: SaveInput) {
  const document = await findDocument(id, userId);
  if (!document) return { status: 404, error: "Document not found." };
  if (document.role === "viewer") {
    return { status: 403, error: "You can only view this document." };
  }

  const content = parseContent(input?.content);
  if (!content || typeof input.title !== "string" || !Number.isInteger(input.version)) {
    return { status: 400, error: "This document is not valid." };
  }

  // Matching on the version means an outdated save can never overwrite a newer one.
  const [saved] = await db
    .update(documents)
    .set({
      title: input.title.trim().slice(0, 200) || "Untitled",
      content,
      version: sql`${documents.version} + 1`,
      updatedAt: new Date(),
    })
    .where(and(eq(documents.id, id), eq(documents.version, input.version as number)))
    .returning({ version: documents.version });
  return saved
    ? { status: 200, version: saved.version }
    : { status: 409, error: "A newer version exists. Copy your changes, then reload." };
}

/** Only the owner can delete. Shares are removed with the document. */
export async function deleteDocument(id: string, userId: string) {
  if (!UUID.test(id)) return false;
  const deleted = await db
    .delete(documents)
    .where(and(eq(documents.id, id), eq(documents.ownerId, userId)))
    .returning({ id: documents.id });
  return deleted.length > 0;
}
