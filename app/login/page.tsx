import { redirect } from "next/navigation";
import { demoPassword, demoUsers } from "../../db/demo-users";
import { getUser } from "../../lib/session";
import { LoginForm } from "./form";

export default async function LoginPage() {
  if (await getUser()) redirect("/");
  return (
    <main className="narrow">
      <h1>Collab Docs</h1>
      <LoginForm />
      <h2>Demo accounts</h2>
      <ul>
        {demoUsers.map((user) => (
          <li key={user.email}>{user.email}</li>
        ))}
      </ul>
      <p>
        Password for all: <code>{demoPassword}</code>
      </p>
    </main>
  );
}
