import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { documentShares, users } from "../db/schema";
import {
  createDocument,
  deleteDocument,
  findDocument,
  listOwned,
  listShared,
  saveDocument,
} from "../lib/documents";

// A real Postgres in memory, built from the same migrations as production.
const { db } = vi.hoisted(() => ({ db: {} as ReturnType<typeof drizzle> }));
vi.mock("../db", () => ({ db }));

const content = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 1 },
      content: [{ type: "text", text: "Plan", marks: [{ type: "bold" }, { type: "underline" }] }],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [{ type: "paragraph", content: [{ type: "text", text: "First" }] }],
        },
      ],
    },
  ],
};

let alice: string, bob: string, carol: string, dave: string;
let id: string;

beforeAll(async () => {
  const real = drizzle(new PGlite());
  Object.setPrototypeOf(db, real);
  await migrate(real, { migrationsFolder: "db/migrations" });
  const rows = await real
    .insert(users)
    .values(["Alice", "Bob", "Carol", "Dave"].map((name) => ({ name, email: name, password: "" })))
    .returning();
  [alice, bob, carol, dave] = rows.map((user) => user.id);
});

beforeEach(async () => {
  id = await createDocument(alice);
  await db.insert(documentShares).values([
    { documentId: id, userId: bob, role: "editor" },
    { documentId: id, userId: carol, role: "viewer" },
  ]);
});

test("a saved document reopens with its title and formatting", async () => {
  const saved = await saveDocument(id, alice, { title: " Plan ", content, version: 1 });
  expect(saved).toEqual({ status: 200, version: 2 });
  expect(await findDocument(id, alice)).toMatchObject({ title: "Plan", content, version: 2 });
});

test("each person gets the right role", async () => {
  expect((await findDocument(id, alice))?.role).toBe("owner");
  expect((await findDocument(id, bob))?.role).toBe("editor");
  expect((await findDocument(id, carol))?.role).toBe("viewer");
  expect(await findDocument(id, dave)).toBeNull();
  expect(await findDocument("not-an-id", alice)).toBeNull();
});

test("only the owner and editors can save", async () => {
  const input = { title: "Changed", content, version: 1 };
  expect((await saveDocument(id, dave, input)).status).toBe(404);
  expect((await saveDocument(id, carol, input)).status).toBe(403);
  expect((await findDocument(id, alice))?.title).toBe("Untitled");
  expect((await saveDocument(id, bob, input)).status).toBe(200);
});

test("an outdated save is rejected and changes nothing", async () => {
  await saveDocument(id, alice, { title: "Newer", content, version: 1 });
  expect((await saveDocument(id, bob, { title: "Older", content, version: 1 })).status).toBe(409);
  expect((await findDocument(id, alice))?.title).toBe("Newer");
});

test("invalid content is rejected", async () => {
  for (const bad of [undefined, "text", { type: "paragraph" }, { type: "doc", content: [{ type: "script" }] }]) {
    expect((await saveDocument(id, alice, { title: "x", content: bad, version: 1 })).status).toBe(400);
  }
  expect((await saveDocument(id, alice, { title: "x", content })).status).toBe(400);
});

test("owned and shared documents are listed separately", async () => {
  const ids = (list: { id: string }[]) => list.map((item) => item.id);
  expect(ids(await listOwned(alice))).toContain(id);
  expect(ids(await listShared(alice))).not.toContain(id);
  expect(ids(await listOwned(bob))).not.toContain(id);
  expect((await listShared(bob)).find((item) => item.id === id)).toMatchObject({
    owner: "Alice",
    role: "editor",
  });
  expect(await listShared(dave)).toEqual([]);
});

test("only the owner can delete, and shares go with the document", async () => {
  for (const user of [bob, carol, dave]) expect(await deleteDocument(id, user)).toBe(false);
  expect(await findDocument(id, alice)).not.toBeNull();

  expect(await deleteDocument(id, alice)).toBe(true);
  expect(await findDocument(id, alice)).toBeNull();
  expect((await listShared(bob)).map((item) => item.id)).not.toContain(id);
  expect((await saveDocument(id, bob, { title: "x", content, version: 1 })).status).toBe(404);
});
