"use client";

import { useFormAction } from "../../lib/use-form-action";
import { login } from "../actions";

export function LoginForm() {
  const { error, email, run, pending } = useFormAction(login);
  return (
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
      <button disabled={pending}>{pending ? "Signing in..." : "Sign in"}</button>
    </form>
  );
}
