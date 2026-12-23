import { requireUser } from "../lib/session";
import { logout } from "./actions";

export default async function Home() {
  const user = await requireUser();
  return (
    <main>
      <header>
        <h1>Collab Docs</h1>
        <form action={logout}>
          {user.name} <button>Sign out</button>
        </form>
      </header>
      <p>No documents yet.</p>
    </main>
  );
}
