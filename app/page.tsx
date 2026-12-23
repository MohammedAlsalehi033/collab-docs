import { listOwned, listShared } from "../lib/documents";
import { importRules } from "../lib/import";
import { requireUser } from "../lib/session";
import { timeAgo } from "../lib/time";
import { logout } from "./actions";
import { DeleteButton } from "./delete-button";
import { ImportButton } from "./import-button";

type Item = { id: string; title: string; updatedAt: Date; owner?: string; role?: string };

function DocumentList({ items, empty }: { items: Item[]; empty: string }) {
  if (!items.length) return <p className="muted">{empty}</p>;
  return (
    <ul className="rows">
      {items.map((item) => (
        <li key={item.id}>
          <a href={`/documents/${item.id}`}>{item.title}</a>
          <span className="muted">
            {item.owner && `${item.owner} · ${item.role} · `}
            <time dateTime={item.updatedAt.toISOString()} title={item.updatedAt.toUTCString()}>
              {timeAgo(item.updatedAt)}
            </time>
          </span>
          {!item.owner && <DeleteButton id={item.id} title={item.title} />}
        </li>
      ))}
    </ul>
  );
}

type Props = { searchParams: Promise<{ q?: string | string[] }> };

export default async function Home({ searchParams }: Props) {
  const user = await requireUser();
  const search = String((await searchParams).q ?? "").trim();
  const [owned, shared] = await Promise.all([
    listOwned(user.id, search),
    listShared(user.id, search),
  ]);
  return (
    <main>
      <header>
        <h1>Collab Docs</h1>
        <form action={logout}>
          {user.name} <button>Sign out</button>
        </form>
      </header>
      <div className="actions">
        <form action="/api/documents" method="post">
          <button className="primary">New document</button>
        </form>
        <ImportButton {...importRules} />
      </div>
      <form className="search">
        <input type="search" name="q" aria-label="Search" placeholder="Search titles and text" defaultValue={search} />
        <button>Search</button>
        {search && <a href="/">Clear</a>}
      </form>
      <h2>Owned by me</h2>
      <DocumentList items={owned} empty={search ? "No matches." : "You have no documents yet. Create one or import a file to start."} />
      <h2>Shared with me</h2>
      <DocumentList items={shared} empty={search ? "No matches." : "Nothing has been shared with you yet."} />
    </main>
  );
}
