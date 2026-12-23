import type { JSONContent } from "@tiptap/core";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../db";
import { documentShares, documents, users } from "../db/schema";
import { requireRole } from "./access";
import { parseContent } from "./content";
import { AppError } from "./errors";
import { canHold, hold } from "./lock";
import { findUserByEmail } from "./users";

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

type SaveInput = { title?: unknown; content?: unknown; version?: unknown } | null;

export async function saveDocument(id: string, userId: string, input: SaveInput) {
  await requireRole(id, userId, "owner", "editor");

  if (typeof input?.title !== "string" || !Number.isInteger(input.version)) {
    throw new AppError(400, "This document is not valid.");
  }

  // The lock and the version make sure a save can never overwrite someone else's work.
  const [saved] = await db
    .update(documents)
    .set({
      title: cleanTitle(input.title),
      content: parseContent(input.content),
      version: sql`${documents.version} + 1`,
      updatedAt: new Date(),
      ...hold(userId),
    })
    .where(
      and(eq(documents.id, id), eq(documents.version, input.version as number), canHold(userId)),
    )
    .returning({ version: documents.version });
  if (!saved) {
    throw new AppError(409, "Someone else has edited this. Copy your changes, then reload.");
  }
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
