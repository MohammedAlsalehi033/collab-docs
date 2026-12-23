import { AppError, NO_CONNECTION, SERVER_PROBLEM } from "./errors";

/** fetch for the browser: every failure becomes an AppError with a clear message. */
export async function send(url: string, init: RequestInit) {
  const response = await fetch(url, init).catch(() => null);
  if (!response) throw new AppError(503, NO_CONNECTION);
  if (response.ok) return response;
  const body = await response.json().catch(() => null);
  // The hosting service refuses very large uploads itself, without a message.
  const fallback = response.status === 413 ? "This is too large to send." : SERVER_PROBLEM;
  throw new AppError(response.status, body?.error ?? fallback);
}
