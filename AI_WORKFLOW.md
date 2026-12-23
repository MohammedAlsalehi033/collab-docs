# How I used AI

## Tool

- I used Claude Code for research, planning, writing code and testing.

## Steps

- First I used it to research the best available packages and tools for the task, so I would not build everything from scratch. For example, the text editor is Tiptap, which is free.
- Then I had a dialog with it to check that we both understood the requirements clearly.
- We defined the parameters of the project and the scope before writing any code.
- Then I asked for small batches of code, one by one, so I could review things more easily.

## Where it saved time

- Comparing packages and hosting options
- Writing the repeated parts, like forms, database code and tests
- Testing many cases that take a long time by hand

## AI mistakes and my changes

- **Edit lock:** AI first wanted to lock the document when someone starts typing. I saw that this causes sync problems, because the page can already have old text. I changed it so the editor's work is saved first, then the owner gets the lock.
- **File import:** the first version passed its tests, but when I tried real Markdown files some of them were refused. After I reported it, AI tested 998 real files and 480 of them failed. After the fix all 998 worked.
- **Row level security:** it was in the first plan. I removed it because it is overcomplicated for this task.
- **Error messages:** they were too general, so I asked for clear messages that tell the user what to do.

## Documents

- I also used AI for the documents.
- I wrote the first draft myself, with my points and no formatting.
- AI fixed the spelling, organized the text and added some missing details, like the test results.
- Then I read it and asked for changes, for example simpler text and simpler titles.

## Testing

- I tried the features myself as they were built. This is how I found the import problem.
- There are 31 automated tests for access rules, the edit lock, saving, history, search, import and attachments.
- AI ran the full app in a real browser with three users signed in at the same time: an owner, an editor and a viewer.
- It also tested bad cases, like a lost connection, a wrong password and a file that is too large.
- The full test found that the document page was too wide on phones. This is fixed.
