import { del, get, put } from "@vercel/blob";
import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { attachments } from "../db/schema";
import { requireRole } from "./access";
import { AppError } from "./errors";

export const MAX_MB = 4;

// The demo uses a public store: anyone with a file's Blob URL could open it. The URL is never
// sent to the browser and its path is random. Use a private store for real data.
const access = "public";
const path = (file: { documentId: string; id: string }) => `${file.documentId}/${file.id}`;

const filesOf = (documentId: string) =>
  db
    .select()
    .from(attachments)
    .where(eq(attachments.documentId, documentId))
    .orderBy(attachments.createdAt);

export async function listAttachments(documentId: string, userId: string) {
  await requireRole(documentId, userId, "owner", "editor", "viewer");
  return filesOf(documentId);
}

export async function addAttachment(documentId: string, userId: string, file: unknown) {
  await requireRole(documentId, userId, "owner", "editor");
  if (!(file instanceof File) || !file.size) throw new AppError(400, "Choose a file that is not empty.");
  if (file.size > MAX_MB * 1024 * 1024) throw new AppError(413, `Files can be up to ${MAX_MB} MB.`);

  const attachment = { id: crypto.randomUUID(), documentId, name: file.name, size: file.size };
  await put(path(attachment), file, { access });
  await db.insert(attachments).values(attachment);
}

async function findAttachment(id: string) {
  const [attachment] = await db
    .select()
    .from(attachments)
    .where(sql`${attachments.id}::text = ${id}`);
  if (!attachment) throw new AppError(404, "Attachment not found.");
  return attachment;
}

export async function downloadAttachment(id: string, userId: string) {
  const attachment = await findAttachment(id);
  await requireRole(attachment.documentId, userId, "owner", "editor", "viewer");
  const file = await get(path(attachment), { access });
  if (!file) throw new AppError(404, "Attachment not found.");
  return new Response(file.stream, {
    headers: {
      // Always downloaded, never opened as a page of this site
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(attachment.name)}`,
      "Cache-Control": "private, no-store",
    },
  });
}

export async function removeAttachment(id: string, userId: string) {
  const attachment = await findAttachment(id);
  await requireRole(attachment.documentId, userId, "owner", "editor");
  await del(path(attachment));
  await db.delete(attachments).where(eq(attachments.id, id));
}

/** Deletes the stored files of a document that is about to be deleted. */
export async function deleteFiles(documentId: string) {
  const files = await filesOf(documentId);
  if (files.length) await del(files.map(path));
}
