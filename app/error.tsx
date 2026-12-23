"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main>
      <h1>This page could not be loaded</h1>
      <p>Something went wrong. Check your internet connection, or try again in a moment.</p>
      <div className="actions">
        <button onClick={retry}>Try again</button>
        <a href="/">Go to my documents</a>
      </div>
    </main>
  );
}
