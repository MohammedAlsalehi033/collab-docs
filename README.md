# Collab Docs

A lightweight collaborative document editor, built with Next.js and TypeScript.

Work in progress: login, documents, the rich-text editor, sharing, file import, the edit lock and rate limits work.

## Run locally

Requires Node.js 22.18 or later and a Postgres database, such as a free [Neon](https://neon.com) one.

```bash
npm install
cp .env.example .env.local   # then fill in your database URLs
npm run db:migrate           # create the tables
npm run db:seed              # add the demo users
npm run dev
```

Then open http://localhost:3000. The demo accounts are shown on the login page.

## Edit lock

One person edits a document at a time, and everyone else sees the changes within about 5 seconds.

- The first owner or editor to open a document can edit it. Others see who is editing.
- When the owner opens a document that an editor is using, the editor's work is saved and the owner takes over. If the editor's page does not answer within 10 seconds, the owner gets the last saved version.
- The lock is released on leaving the page, after 2 minutes without typing, or 15 seconds after the page stops responding.

## File import

Only `.txt` and `.md` files can be imported, up to 500 KB each. Each file becomes a new editable document.

- Markdown headings, bold, italic, lists, links, quotes and code keep their formatting.
- Tables, task lists and raw HTML are kept as plain text. Images become links.
- Word files (`.docx`) are out of scope.

## Rate limits

- Sign-in: 10 attempts per minute from one network address.
- New and imported documents: 20 per minute for each user.
- Saves: 120 per minute for each user. Autosave retries by itself.

These limit abuse such as password guessing. They do not stop a real DDoS attack, which has to be handled by the hosting provider.

## Tests

```bash
npm test
```

The tests run against an in-memory Postgres, so they need no database setup.
