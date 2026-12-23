"use client";

import { type ChangeEvent, useState } from "react";
import type { AppError } from "../lib/errors";
import { send } from "../lib/send";

export function ImportButton({ accept, hint }: { accept: string; hint: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload({ target }: ChangeEvent<HTMLInputElement>) {
    const body = new FormData();
    body.append("file", target.files![0]);
    target.value = ""; // lets the same file be chosen again
    setBusy(true);
    setError("");
    try {
      window.location.href = (await send("/api/documents", { method: "POST", body })).url;
    } catch (thrown) {
      setError((thrown as AppError).message);
      setBusy(false);
    }
  }

  return (
    <>
      <label className="button">
        Import file
        <input type="file" accept={accept} disabled={busy} onChange={upload} />
      </label>
      <span className="muted">{busy ? "Importing..." : hint}</span>
      <span role="alert">{error}</span>
    </>
  );
}
