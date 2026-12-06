# Writing AGENTS.md

Read this before creating or editing an `AGENTS.md` or a file in an `agents/` directory.

## What an `AGENTS.md` holds

What a reader cannot learn from one file of code: who owns a question, what whoever changes it must do, the rules and accepted boundaries that span many mechanisms, the layout of the area, and how to validate a change.

- A mechanism's cases, examples and edge forms live in the contract comment above its definition and in the tests that lock them. Before writing a sentence that names a symbol, read that symbol's contract: what it says is not repeated, and the rule in one sentence followed by the symbol is the whole entry
- A boundary accepted for one spelling lives at the deciding code and in its test, not in a list here
- A rule lives once, in the lowest file whose directory covers everything it governs; another area that relies on it points at it by path
- A file states what is, not how it came to be: no history, and no counts or inventories that the next change makes stale
- Every symbol, file and command a file names exists; a rename updates the files that name it

## Size limits

A harness started inside a directory loads the files from the repository root down to it, and only so much of them:

- One `AGENTS.md` holds at most 24,000 bytes: Antigravity cuts a rule file there
- The files from the root down to any `AGENTS.md` hold at most 32 KiB together: Codex stops adding files there

`npm run test-agents-md` holds both. A file near its limit is split by subject, as below, not squeezed.

## `agents/`: files read on demand

A procedure or a reference that one kind of task needs lives in a file in the `agents/` directory next to the `AGENTS.md` of its area, and that `AGENTS.md` says when to read it.

- The pointer names a task or a subject a reader recognizes from the task in hand - "before adding a polyfill", "before changing, reviewing or judging a finding about destructuring" - never a topic to keep in mind
- What every change in the area has to know stays in `AGENTS.md`: a file read on demand is sometimes not read
- One subject per Markdown file; the limits above do not apply, the rest of this guide does
- A file that the `AGENTS.md` next to its directory does not name by its path, `agents/<name>.md`, as inline code or a link target, is a file nobody reads, and the test fails on it, as it does on a path that names no file

## In a package

A published package lists `/AGENTS.md`, and `/agents/` once it has one, in its `.npmignore`; one nested deeper is listed the same way, by its path from the package root.

## Form

Lists over dense paragraphs, one rule per item; English, ASCII where possible.
