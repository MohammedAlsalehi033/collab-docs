# Architecture

## Number of users

- I checked the company profile on different job boards. The biggest number I could find was 200 employees, so I built the system with that in mind.
- This is my own assumption, not a confirmed number. The demo itself will be used by about 5 people.

# No WebSockets because of Vercel

- I do not have a free server available right now, because I already used my free trials on other projects. So I used Vercel.
- The good side is that Vercel deploys automatically on every push and is easy to access.
- **The cost is that I could not use long lasting, persistent WebSocket connections.**
- Because of that, the app uses polling. The page asks the server for changes every 2 seconds while editing and every 5 seconds while reading.
- **If I had a server, I would not use polling.** WebSockets are more effective. Updates arrive right away and there are far fewer requests.

## System and database

- I started with the users and their roles, then the database tables.
- I chose a monolith. One Next.js app holds the pages and the server code. It can easily handle 200 users and it is much less complex than separate services.
- The database is Postgres on Neon.

Tables:

- `users` and `sessions` for login
- `documents` for the title, the content and the edit lock
- `document_shares` for who can open a document and with which role
- `document_versions` for the history
- `attachments` for the file details. The files themselves are in Vercel Blob
- `rate_limits` for counting requests

## Sharing

- There is one type of user. The role depends on the document: owner, editor or viewer.
- My first plan was access lists (ACL) together with row level security in the database. I decided that row level security is overcomplicated for this task, so I used ACL only.
- The access list is the `document_shares` table. Every document request is checked against it on the server, in one place in the code.
- A user without access gets "not found", so they cannot tell that the document exists.

## Locking

- To keep sharing simple and prevent conflicts, only one person can edit a document at a time. Others can read it and see who is editing.
- Between editors, the first one to open the document gets the lock.
- The owner has priority. When the owner opens the document, the editor's work is saved first, then the owner takes over.
- If the editor's page does not answer in 10 seconds, the owner gets the last saved version.
- Real time editing together was optional in the task, so I left it out.

## UI and UX

- I kept the UI as simple as possible to write less code. With AI it is very easy to make a website look fancy, but this task is mainly about business logic.
- **A simple UI does not mean a bad UX.** I spent the effort on how the app behaves:
  - It saves by itself and always shows if the work is saved.
  - If the connection is lost, the text stays on the screen and the app keeps trying to save it.
  - Error messages say what happened and what to do next.
  - Users can always see who is editing.

## Limits

- Login uses ready demo accounts. There is no sign up or password reset. Passwords are still stored hashed.
- Rate limits stop simple abuse, like guessing passwords. They do not stop a real DDoS attack.
- Import supports `.txt` and `.md` only. Word files need another library and do not convert cleanly.
- PDF export uses the print window of the browser.
- Attachments use a public file store, so anyone who had the direct link to a file could open it. The app never shows that link. Real data needs a private store.

## Next steps

With another 2 to 4 hours:

- Move to a server that is always on and replace polling with WebSockets
- Move attachments to a private store
- Show a preview of an old version before restoring it

Later:

- Real time editing together
- Comments
- Sign up and password reset
