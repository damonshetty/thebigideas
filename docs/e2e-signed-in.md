# Checking the member pages in a browser

This note is for Damon. It describes a check that opens the site in a browser, signs in, and looks at the pages a member and a moderator use. It also looks for serious accessibility problems, such as a control that cannot be reached from the keyboard.

You do not need to read the code. The steps at the bottom are enough to run it on your computer.

## What it looks at

- **Signing in.** A test member and a test moderator each sign in. The passwords are made up when the check starts. They are not saved in the project.
- **Submitting an idea.** The form is at `/submit` (“Submit a new idea”). The check fills it in and sends it using only the keyboard: Tab, typing, Space for the tick boxes, and Enter. No mouse.
- **Suggesting a correction.** The form is at `/suggest/…` (“Suggest a source or correction”). A signed-in member can send a note about a fact. That is also done from the keyboard.
- **The moderation queue.** The page is `/moderation`. A moderator can see the idea and the suggestion that were just sent. A member cannot. Someone who is not signed in cannot. Those two get the site’s normal “page not found” page.
- **Accessibility.** A tool called axe reads the submit page, the suggest page, and the moderation queue. The check fails if axe finds a **serious** or **critical** problem. Smaller notes are recorded but do not fail the check on their own.
- **Portfolio mode.** This is the read-only showcase. With it switched on, “Submit an idea” is hidden, the submit form is hidden, and the suggest form is hidden. A short notice explains that those actions are turned off.

## It does not use your database

The check refuses to use the database on your PC (the one on port 5544) and it refuses to use the database named in the app’s own settings file.

On your computer it starts a temporary database in Docker, listens only on this machine, and deletes that database when it finishes. On GitHub it uses a fresh temporary database that exists only for that run. Nothing is written to the live site.

The temporary database has no password of its own. The member and moderator passwords exist only for that run. They are written to a private temporary file outside the project, which is deleted at the end. If a check fails, the saved browser trace can still contain that temporary password. It stops working as soon as the temporary database is deleted.

## How to run it on your computer

You need Docker Desktop installed and running, and the same Node.js you already use for the site.

1. Open a terminal.
2. Go to the project folder (the folder that contains `app`).
3. Run:

```
bash app/scripts/e2e-signed-in.sh
```

The first time, it downloads a database and a browser. That can take a few minutes. Later runs are shorter.

When it finishes with no error, the check passed. If something fails, pictures and a trace of the browser are saved in `app/test-results`. You can send that folder to whoever is fixing it.

If you had already set `DATABASE_URL` in the terminal, the script stops on purpose. Close that terminal, open a new one, and run the command again. Do not point it at your own database.

## What GitHub does

Every pull request runs the same check on GitHub’s ordinary free runners (`ubuntu-latest`). It does not use your PC. If the check fails, the pictures and the trace are attached to that run so they can be downloaded.
