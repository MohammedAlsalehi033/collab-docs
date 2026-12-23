"use client";

import { type ChangeEvent, useState } from "react";
import type { AppError } from "../lib/errors";
import { send } from "../lib/send";

export function ImportButton({ accept, hint }: { accept: string; hint: string }) {
  const [message, setMessage] = useState("");

  async function upload({ target }: ChangeEvent<HTMLInputElement>) {
    const body = new FormData();
    body.append("file", target.files![0]);
    target.value = ""; // lets the same file be chosen again
    setMessage("Importing...");
    try {
      window.location.href = (await send("/api/documents", { method: "POST", body })).url;
    } catch (error) {
      setMessage((error as AppError).message);
    }
  }

  return (
    <>
      <label className="button">
        Import file
        <input type="file" accept={accept} onChange={upload} />
      </label>
      <span className="muted">{hint}</span>
      <span role="alert">{message}</span>
    </>
  );
}
