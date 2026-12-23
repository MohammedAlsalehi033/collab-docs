import { redirect } from "next/navigation";
import { getUser } from "../../lib/session";
import { LoginForm } from "./form";

export const metadata = { title: "Sign in · Collab Docs" };

export default async function LoginPage() {
  if (await getUser()) redirect("/");
  return (
    <main className="narrow">
      <h1>Collab Docs</h1>
      <LoginForm />
    </main>
  );
}
