import { AppError } from "./errors";

/** fetch for the browser: every failure becomes an AppError with a clear message. */
export async function send(url: string, init: RequestInit) {
  const response = await fetch(url, init).catch(() => null);
  if (response?.ok) return response;
  const body = await response?.json().catch(() => null);
  throw new AppError(
    response?.status ?? 503,
    body?.error ?? "Something went wrong. Please try again.",
  );
}
