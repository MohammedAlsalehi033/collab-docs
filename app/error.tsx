"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main>
      <h1>Something went wrong</h1>
      <button onClick={retry}>Try again</button>
    </main>
  );
}
