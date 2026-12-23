# Collab Docs

A lightweight collaborative document editor, built with Next.js and TypeScript.

Work in progress: login works; documents and sharing come next.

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
