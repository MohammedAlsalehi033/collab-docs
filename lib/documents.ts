import type { JSONContent } from "@tiptap/core";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../db";
import { documentShares, documents, users } from "../db/schema";
import { parseContent } from "./content";
import { AppError } from "./errors";
import { findUserByEmail } from "./users";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const cleanTitle = (title: string) => title.trim().slice(0, 200) || "Untitled";

type NewDocument = { title?: string; content?: JSONContent };

export async function createDocument(ownerId: string, { title = "", content }: NewDocument = {}) {
  const [document] = await db
    .insert(documents)
    .values({ ownerId, title: cleanTitle(title), content })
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
  const role: Role | null = row.document.ownerId === userId ? "owner" : row.sharedRole;
  return role && { ...row.document, role };
}

type Role = "owner" | "editor" | "viewer";

/** Every change goes through here, so the access rules live in one place. */
async function requireRole(id: string, userId: string, ...allowed: Role[]) {
  const document = await findDocument(id, userId);
  if (!document) throw new AppError(404, "Document not found.");
  if (!allowed.includes(document.role)) {
    throw new AppError(403, "You do not have permission to do this.");
  }
}

type SaveInput = { title?: unknown; content?: unknown; version?: unknown } | null;

export async function saveDocument(id: string, userId: string, input: SaveInput) {
  await requireRole(id, userId, "owner", "editor");

  if (typeof input?.title !== "string" || !Number.isInteger(input.version)) {
    throw new AppError(400, "This document is not valid.");
  }

  // Matching on the version means an outdated save can never overwrite a newer one.
  const [saved] = await db
    .update(documents)
    .set({
      title: cleanTitle(input.title),
      content: parseContent(input.content),
      version: sql`${documents.version} + 1`,
      updatedAt: new Date(),
    })
    .where(and(eq(documents.id, id), eq(documents.version, input.version as number)))
    .returning({ version: documents.version });
  if (!saved) throw new AppError(409, "A newer version exists. Copy your changes, then reload.");
  return saved;
}

/** Shares are removed with the document. */
export async function deleteDocument(id: string, userId: string) {
  await requireRole(id, userId, "owner");
  await db.delete(documents).where(eq(documents.id, id));
}

export async function listPeople(id: string, userId: string) {
  await requireRole(id, userId, "owner");
  return db
    .select({ name: users.name, email: users.email, role: documentShares.role })
    .from(documentShares)
    .innerJoin(users, eq(users.id, documentShares.userId))
    .where(eq(documentShares.documentId, id))
    .orderBy(users.name);
}

/** Adds a person, changes their role, or removes them when the role is "none". */
export async function shareDocument(id: string, ownerId: string, email: unknown, role: unknown) {
  await requireRole(id, ownerId, "owner");

  const person = await findUserByEmail(email);
  if (!person) throw new AppError(404, "No user has this email address.");
  if (person.id === ownerId) throw new AppError(400, "You already own this document.");

  if (role === "none") {
    await db
      .delete(documentShares)
      .where(and(eq(documentShares.documentId, id), eq(documentShares.userId, person.id)));
  } else if (role === "editor" || role === "viewer") {
    await db
      .insert(documentShares)
      .values({ documentId: id, userId: person.id, role })
      .onConflictDoUpdate({
        target: [documentShares.documentId, documentShares.userId],
        set: { role },
      });
  } else {
    throw new AppError(400, "Choose Editor or Viewer.");
  }
}
