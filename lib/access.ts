import { and, eq } from "drizzle-orm";
import { db } from "../db";
import { documentShares, documents } from "../db/schema";
import { AppError } from "./errors";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type Role = "owner" | "editor" | "viewer";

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
  const role: Role | null = row.document.ownerId === userId ? "owner" : row.sharedRole;
  return role && { ...row.document, role };
}

/** Every request goes through here, so the access rules live in one place. */
export async function requireRole(id: string, userId: string, ...allowed: Role[]) {
  const document = await findDocument(id, userId);
  if (!document) throw new AppError(404, "This document was deleted, or you no longer have access to it.");
  if (!allowed.includes(document.role)) {
    throw new AppError(
      403,
      allowed.includes("editor")
        ? "You can only view this document. Ask its owner for Editor access."
        : "Only the owner of this document can do this.",
    );
  }
  return document;
}
