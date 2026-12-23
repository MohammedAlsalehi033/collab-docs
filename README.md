# Collab Docs

A simple document editor where people can write, share and edit documents.

- Live app: https://collab-docs-mohammad-alsalehis-projects.vercel.app
- Design and decisions: [ARCHITECTURE.md](ARCHITECTURE.md)
- How I used AI: [AI_WORKFLOW.md](AI_WORKFLOW.md)
- What works and what does not: [SUBMISSION.md](SUBMISSION.md)

Built with Next.js, TypeScript, Tiptap for the editor and Postgres for the data.

## Demo accounts

- alice@example.com
- bob@example.com
- carol@example.com

The password for all of them is `demo1234`.

## Run locally

Requires Node.js 22.18 or later and a Postgres database, such as a free [Neon](https://neon.com) one.

```bash
npm install
cp .env.example .env.local   # then fill in your database URLs
npm run db:migrate           # create the tables
npm run db:seed              # add the demo users
npm run dev
```

Then open http://localhost:3000 and sign in with a demo account.

Attachments also need a file store, see [Attachments](#attachments). Everything else works without it.

## Edit lock

One person edits a document at a time. Everyone else sees the changes after about 5 seconds.

- The first owner or editor to open a document can edit it. Others see who is editing.
- When the owner opens a document that an editor is using, the editor's work is saved and the owner takes over. If the editor's page does not answer within 10 seconds, the owner gets the last saved version.
- The lock is released on leaving the page, after 2 minutes without typing, or 15 seconds after the page stops responding.

## File import

Only `.txt` and `.md` files can be imported, up to 500 KB each. Each file becomes a new editable document.

- Markdown headings, bold, italic, lists, links, quotes and code keep their formatting.
- Tables, task lists and raw HTML are kept as plain text. Images become links.
- Word files (`.docx`) are out of scope.

## Export, copies and search

- **Export Markdown** downloads a `.md` file that can be imported again. Underline is written as `<u>`, because Markdown has no underline.
- **Export PDF** opens the browser's print window with a clean layout. Choose "Save as PDF" there.
- **Make a copy** creates a new document owned by the person who copies it. Anyone who can open a document can export or copy it.
- **Search** looks through the titles and text of the documents a user owns or has been given access to.

## Version history

Owners and editors can open **History** and restore an earlier version.

- One person's saves within 10 minutes count as one version. The original is always kept.
- Restoring adds a new version, so nothing is lost and it can be undone.
- Viewers cannot see the history, because it may contain text that was removed on purpose.

## Attachments

Owners and editors can attach any type of file to a document, up to 4 MB each. Everyone with access to the document can download them.

- Files are kept in [Vercel Blob](https://vercel.com/docs/vercel-blob). Downloads go through the app, which checks access first.
- The demo uses a public store, so anyone who had a file's Blob URL could open it. The app never shows that URL and its path is random, but real data should use a private store (`access` in `lib/attachments.ts`).
- Attachments are deleted with their document. They are not copied when you make a copy of a document.
- To use attachments, create a **public** Blob store and set `BLOB_READ_WRITE_TOKEN`. Everything else works without it.

## Rate limits

- Sign-in: 10 attempts per minute from one network address.
- New and imported documents: 20 per minute for each user.
- Attachments: 20 uploads per minute for each user.
- Saves: 120 per minute for each user. Autosave retries by itself.

These limit abuse such as password guessing. They do not stop a real DDoS attack, which has to be handled by the hosting provider.

## Tests

```bash
npm test
```

The tests run against an in-memory Postgres, so they need no database setup.
