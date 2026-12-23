"use client";

import { demoPassword, demoUsers } from "../../db/demo-users";
import { useFormAction } from "../../lib/use-form-action";
import { login } from "../actions";

export function LoginForm() {
  const { error, email, run, pending } = useFormAction(login);
  return (
    <>
      <form action={run}>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" defaultValue={email} required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={pending}>
          {pending ? "Signing in..." : "Sign in"}
        </button>
      </form>
      <h2>Demo accounts</h2>
      <p>
        Choose one to sign in right away. Password for all: <code>{demoPassword}</code>
      </p>
      <ul className="rows">
        {demoUsers.map((user) => (
          <li key={user.email}>
            <span>{user.email}</span>
            <form action={run}>
              <input type="hidden" name="email" value={user.email} />
              <input type="hidden" name="password" value={demoPassword} />
              <button disabled={pending}>Sign in as {user.name}</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
