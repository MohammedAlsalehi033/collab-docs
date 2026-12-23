import type { JSONContent } from "@tiptap/core";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "../db";
import { documentShares, documents, documentVersions, users } from "../db/schema";
import { requireRole } from "./access";
import { deleteFiles } from "./attachments";
import { parseContent } from "./content";
import { AppError } from "./errors";
import { canHold, hold } from "./lock";
import { findUserByEmail } from "./users";

const cleanTitle = (title: string) => title.trim().slice(0, 200) || "Untitled";

type NewDocument = { title?: string; content?: JSONContent };

export async function createDocument(ownerId: string, { title = "", content }: NewDocument = {}) {
  return db.transaction(async (tx) => {
    const [document] = await tx
      .insert(documents)
      .values({ ownerId, title: cleanTitle(title), content })
      .returning();
    await tx
      .insert(documentVersions)
      .values({ ...document, documentId: document.id, userId: ownerId });
    return document.id;
  });
}

/** Anyone who can read a document can make their own copy of it. */
export async function copyDocument(id: string, userId: string) {
  const { title, content } = await requireRole(id, userId, "owner", "editor", "viewer");
  return createDocument(userId, { title: `Copy of ${title}`, content: content as JSONContent });
}

// The text of a document: formatting does not split words, but blocks and line breaks do.
const plainText = sql`(
  select string_agg(coalesce(node ->> 'text', ' '), '' order by position)
  from jsonb_path_query(
    ${documents.content},
    'strict $.** ? (@.type == "text" || @.type == "hardBreak" || exists(@.content))'
  ) with ordinality as nodes(node, position)
)`;

const matches = (search: string) =>
  search
    ? sql`strpos(lower(${documents.title} || ' ' || coalesce(${plainText}, '')), lower(${search})) > 0`
    : undefined;

export function listOwned(userId: string, search = "") {
  return db
    .select({ id: documents.id, title: documents.title, updatedAt: documents.updatedAt })
    .from(documents)
    .where(and(eq(documents.ownerId, userId), matches(search)))
    .orderBy(desc(documents.updatedAt));
}

export function listShared(userId: string, search = "") {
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
    .where(and(eq(documentShares.userId, userId), matches(search)))
    .orderBy(desc(documents.updatedAt));
}

type SaveInput = { title?: unknown; content?: unknown; version?: unknown } | null;

export async function saveDocument(
  id: string,
  userId: string,
  input: SaveInput,
  isRestore = false,
) {
  await requireRole(id, userId, "owner", "editor");

  if (typeof input?.title !== "string" || !Number.isInteger(input.version)) {
    throw new AppError(400, "This document is not valid.");
  }

  const version = input.version as number;
  const changes = {
    title: cleanTitle(input.title),
    content: parseContent(input.content),
    version: version + 1,
  };
  return db.transaction(async (tx) => {
    // The lock and the version make sure a save can never overwrite someone else's work.
    const saved = await tx
      .update(documents)
      .set({ ...changes, updatedAt: new Date(), ...hold(userId) })
      .where(and(eq(documents.id, id), eq(documents.version, version), canHold(userId)))
      .returning({ id: documents.id });
    if (!saved.length) {
      throw new AppError(409, "Someone else has changed this document. Reload the page to see the latest version.");
    }

    // Autosave runs all the time, so one person's saves within 10 minutes share one version.
    // The original and the state before a restore are always kept.
    const { documentId, createdAt } = documentVersions;
    const updated = await tx
      .update(documentVersions)
      .set({ ...changes, savedAt: new Date() })
      .where(
        and(
          eq(documentId, id),
          eq(documentVersions.userId, userId),
          gt(documentVersions.version, 1),
          sql`${documentVersions.version} = (select max(version) from document_versions where document_id = ${id})`,
          gt(createdAt, sql`now() - interval '10 minutes'`),
          sql`not ${isRestore}::boolean`,
        ),
      )
      .returning({ version: documentVersions.version });
    if (!updated.length) {
      await tx.insert(documentVersions).values({ ...changes, documentId: id, userId });
    }
    return { version: changes.version };
  });
}

/** Viewers cannot see earlier versions: they may contain text that was removed on purpose. */
export async function listVersions(id: string, userId: string) {
  await requireRole(id, userId, "owner", "editor");
  return db
    .select({
      version: documentVersions.version,
      title: documentVersions.title,
      name: users.name,
      savedAt: documentVersions.savedAt,
    })
    .from(documentVersions)
    .innerJoin(users, eq(users.id, documentVersions.userId))
    .where(eq(documentVersions.documentId, id))
    .orderBy(desc(documentVersions.version));
}

type RestoreInput = { restore?: unknown; version?: unknown } | null;

/** Saves an earlier version as the newest one, under the same rules as any other save. */
export async function restoreVersion(id: string, userId: string, input: RestoreInput) {
  await requireRole(id, userId, "owner", "editor");
  const [earlier] = await db
    .select()
    .from(documentVersions)
    .where(
      and(eq(documentVersions.documentId, id), sql`${documentVersions.version}::text = ${String(input?.restore)}`),
    );
  if (!earlier) throw new AppError(404, "This version no longer exists. Open the history again.");
  return saveDocument(id, userId, { ...earlier, version: input?.version }, true);
}

/** Shares and attachments are removed with the document. */
export async function deleteDocument(id: string, userId: string) {
  await requireRole(id, userId, "owner");
  await deleteFiles(id);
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
  if (!person) throw new AppError(404, "No account uses this email address. Check the spelling.");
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
