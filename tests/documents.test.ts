import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { documentShares, documents, rateLimits, users } from "../db/schema";
import { findDocument } from "../lib/access";
import {
  createDocument,
  deleteDocument,
  listOwned,
  listPeople,
  listShared,
  saveDocument,
  shareDocument,
} from "../lib/documents";
import { syncLock } from "../lib/lock";
import { limit } from "../lib/rate-limit";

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
    .values(["Alice", "Bob", "Carol", "Dave"].map((name) => ({ name, email: `${name.toLowerCase()}@test`, password: "" })))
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

const save = (user: string, changes = {}) =>
  saveDocument(id, user, { title: "Changed", content, version: 1, ...changes });
const roleOf = async (user: string) => (await findDocument(id, user))?.role;
const fails = (action: Promise<unknown>, status: number) =>
  expect(action).rejects.toMatchObject({ status });

test("a saved document reopens with its title and formatting", async () => {
  expect(await save(alice, { title: " Plan " })).toEqual({ version: 2 });
  expect(await findDocument(id, alice)).toMatchObject({ title: "Plan", content, version: 2 });
});

test("each person gets the right role", async () => {
  expect(await Promise.all([alice, bob, carol, dave].map(roleOf))).toEqual([
    "owner",
    "editor",
    "viewer",
    undefined,
  ]);
  expect(await findDocument("not-an-id", alice)).toBeNull();
});

test("only the owner and editors can save", async () => {
  await fails(save(dave), 404);
  await fails(save(carol), 403);
  expect((await findDocument(id, alice))?.title).toBe("Untitled");
  await save(bob);
});

test("an outdated save is rejected and changes nothing", async () => {
  await save(alice, { title: "Newer" });
  await fails(save(alice, { title: "Older" }), 409);
  expect((await findDocument(id, alice))?.title).toBe("Newer");
});

test("invalid input is rejected", async () => {
  const badContent = [undefined, "text", { type: "paragraph" }, { type: "doc", content: [{ type: "script" }] }];
  for (const bad of badContent) await fails(save(alice, { content: bad }), 400);
  await fails(save(alice, { version: undefined }), 400);
  await fails(saveDocument(id, alice, null), 400);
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
  await fails(deleteDocument(id, bob), 403);
  await fails(deleteDocument(id, dave), 404);
  await deleteDocument(id, alice);
  expect(await findDocument(id, alice)).toBeNull();
  await fails(save(bob), 404);
});

test("the owner can add people, change their role and remove them", async () => {
  await shareDocument(id, alice, " DAVE@test ", "viewer");
  expect(await roleOf(dave)).toBe("viewer");
  await shareDocument(id, alice, "dave@test", "editor");
  expect(await roleOf(dave)).toBe("editor");
  expect((await listPeople(id, alice)).map((person) => person.name)).toEqual(["Bob", "Carol", "Dave"]);
  await shareDocument(id, alice, "dave@test", "none");
  expect(await roleOf(dave)).toBeUndefined();
});

test("sharing is limited to the owner and to valid input", async () => {
  await fails(shareDocument(id, bob, "dave@test", "viewer"), 403);
  await fails(listPeople(id, carol), 403);
  await fails(shareDocument(id, alice, "nobody@test", "viewer"), 404);
  await fails(shareDocument(id, alice, "alice@test", "viewer"), 400);
  await fails(shareDocument(id, alice, "dave@test", "owner"), 400);
  expect(await roleOf(dave)).toBeUndefined();
});

const edit = (user: string) => syncLock(id, user, { action: "edit", version: 1 });
const release = (user: string) => syncLock(id, user, { action: "release", version: 1 });
/** Moves the lock's clock forward. */
const wait = (seconds: number) => {
  const earlier = sql`make_interval(secs => ${seconds})`;
  return db.update(documents).set({
    lockExpiresAt: sql`${documents.lockExpiresAt} - ${earlier}`,
    takeoverRequestedAt: sql`${documents.takeoverRequestedAt} - ${earlier}`,
  });
};

test("among editors, the first one gets the lock until they release it", async () => {
  await shareDocument(id, alice, "dave@test", "editor");
  expect(await edit(bob)).toMatchObject({ canEdit: true, holder: "Bob" });
  expect(await edit(dave)).toMatchObject({ canEdit: false, holder: "Bob", takeover: false });
  await fails(save(dave), 409);
  await release(dave); // only the holder can release
  expect((await edit(dave)).canEdit).toBe(false);
  await release(bob);
  expect((await edit(dave)).canEdit).toBe(true);
});

test("the lock expires when its holder stops checking in", async () => {
  await shareDocument(id, alice, "dave@test", "editor");
  await edit(bob);
  await wait(10);
  expect((await edit(dave)).canEdit).toBe(false);
  await wait(16);
  expect((await edit(dave)).canEdit).toBe(true);
  await fails(save(bob), 409);
});

test("the owner takes over after the editor's work is saved", async () => {
  await edit(bob);
  expect(await edit(alice)).toMatchObject({ canEdit: false, holder: "Bob" });
  expect(await edit(bob)).toMatchObject({ canEdit: true, takeover: true });
  await save(bob, { title: "Bob's work" });
  await release(bob);
  expect((await edit(bob)).canEdit).toBe(false); // reserved for the owner

  const state = await edit(alice);
  expect(state).toMatchObject({ canEdit: true, holder: "Alice", takeover: false });
  expect(state.document).toMatchObject({ title: "Bob's work", version: 2 });
  await fails(save(bob, { version: 2 }), 409);
});

test("the owner takes over after 10 seconds if the editor does not answer", async () => {
  await edit(bob);
  await edit(alice);
  await wait(9);
  expect((await edit(alice)).canEdit).toBe(false);
  await wait(2);
  expect((await edit(alice)).canEdit).toBe(true);
  expect((await edit(bob)).canEdit).toBe(false);
});

test("viewers and outsiders cannot take the lock", async () => {
  expect(await edit(carol)).toMatchObject({ canEdit: false, mayEdit: false, holder: null });
  await fails(edit(dave), 404);
});

test("the rate limit blocks only the key that went over it, until the minute is over", async () => {
  const uses = await Promise.allSettled([1, 2, 3, 4, 5].map(() => limit("a", 3)));
  expect(uses.filter((use) => use.status === "fulfilled")).toHaveLength(3);
  await fails(limit("a", 3), 429);
  await limit("b", 3);

  await db.update(rateLimits).set({ resetAt: sql`now() - interval '1 second'` });
  await limit("a", 3);
  expect(await db.select().from(rateLimits)).toMatchObject([{ key: "a", count: 1 }]);
});
