import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const time = (name: string) => timestamp(name, { withTimezone: true });

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  // scrypt hash, see lib/password.ts
  password: text("password").notNull(),
});

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("Untitled"),
    // Tiptap JSON
    content: jsonb("content")
      .notNull()
      .default({ type: "doc", content: [{ type: "paragraph" }] }),
    // Goes up on every save, so an outdated save can be rejected
    version: integer("version").notNull().default(1),
    // Edit lock: one person edits at a time
    lockHolderId: uuid("lock_holder_id").references(() => users.id, {
      onDelete: "set null",
    }),
    lockExpiresAt: time("lock_expires_at"),
    takeoverRequestedAt: time("takeover_requested_at"),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [index("documents_owner_id_idx").on(t.ownerId)],
);

// Who a document is shared with. The owner is only in documents.owner_id.
export const documentShares = pgTable(
  "document_shares",
  {
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["editor", "viewer"] }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.documentId, t.userId] }),
    index("document_shares_user_id_idx").on(t.userId),
    check("document_shares_role_check", sql`${t.role} in ('editor', 'viewer')`),
  ],
);

// Earlier states of a document. Version 1 is the original; the newest one is the current state.
export const documentVersions = pgTable(
  "document_versions",
  {
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    content: jsonb("content").notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
    savedAt: time("saved_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.documentId, t.version] })],
);

// Files added to a document. The file itself is in Vercel Blob, see lib/attachments.ts
export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    size: integer("size").notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (t) => [index("attachments_document_id_idx").on(t.documentId)],
);

export const sessions = pgTable("sessions", {
  // SHA-256 of the cookie token, so a leaked table cannot be used to log in
  id: text("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: time("expires_at").notNull(),
});

// Counters live here because server instances do not share memory
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: time("reset_at").notNull(),
});
