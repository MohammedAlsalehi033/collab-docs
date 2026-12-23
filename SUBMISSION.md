# Submission

## Links

- Live app: https://collab-docs-mohammad-alsalehis-projects.vercel.app
- Source code: https://github.com/MohammedAlsalehi033/collab-docs
- Video: ADD VIDEO LINK HERE

## Demo accounts

The password for all of them is `demo1234`.

- alice@example.com
- bob@example.com
- carol@example.com

To try sharing, sign in with one account in a normal window and another one in a private window.

## What is included

- Source code
- `README.md` with the setup steps and the features
- `ARCHITECTURE.md` with the design and the decisions
- `AI_WORKFLOW.md` with how I used AI
- `SUBMISSION.md`, this file
- A text file with the video link

## What works

- Sign in and sign out with the demo accounts
- Create, rename, edit, save, reopen and delete documents
- Bold, italic, underline, headings and lists
- Import `.txt` and `.md` files up to 500 KB
- Share a document as editor or viewer, change the role and remove access
- Owned and shared documents are shown in separate lists
- Only one person edits at a time, and the owner can take over
- Version history with restore
- Export to Markdown and PDF
- Make a copy
- Search in titles and text
- Attachments up to 4 MB
- Rate limits and clear error messages

## What is not complete

- Updates use polling and not WebSockets, so other people see changes after a few seconds. The reason is in `ARCHITECTURE.md`.
- Two people cannot type in the same document at the same time.
- Attachments are in a public file store. The app checks access, but anyone who had the direct link could open the file.
- If the connection is lost while adding an attachment, the error page can show instead of a message.
- The history has no preview before restoring.
- There is no sign up or password reset.

## With another 2 to 4 hours

- Move to a server that is always on and use WebSockets
- Move attachments to a private store
- Add a preview to the history
