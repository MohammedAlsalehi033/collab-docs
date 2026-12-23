# Submission

## Links

- Live app: https://collab-docs-mohammad-alsalehis-projects.vercel.app
- Source code: https://github.com/MohammedAlsalehi033/collab-docs
- Video: https://drive.google.com/file/d/1RqSZdeZGl42vZog8jd-Yj7SPkJ7lAK3I/view

## Demo accounts

The password for all of them is `demo1234`.

- alice@example.com
- bob@example.com
- carol@example.com

To try sharing:

- Sign in as Alice in a normal window and as Bob in a private window.
- As Alice, create a document and share it with `bob@example.com` as editor.
- Open it as Bob while Alice has it open. Bob can read it and sees who is editing.
- Close it as Alice and click Edit as Bob. Now Bob can edit.
- Open it again as Alice. Bob's work is saved and Alice takes over.

## What is included

- `source-code.zip` with the source code
- `README.md` with the setup steps and the features
- `ARCHITECTURE.md` with the design and the decisions
- `AI_WORKFLOW.md` with how I used AI
- `SUBMISSION.md`, this file
- `live-url.txt` with the live app link
- `video-url.txt` with the video link
- `walkthrough.mp4`, the video itself
- `screenshots` with pictures of the main screens

## What works

- Sign in and sign out with the demo accounts
- Create, rename, edit, save, reopen and delete documents
- Bold, italic, underline, headings, lists, links, quotes, undo and redo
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
