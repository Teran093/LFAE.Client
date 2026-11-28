---
name: migrate-page
description: Migrate one page of the Astro site (lfae-website) into this Angular project, following MIGRATION.md. Use when the user asks to migrate, port or rebuild an Astro page (about, events, churches, ceape, resources, give, contact, privacy, terms, 404). Temporary: deleted with MIGRATION.md.
argument-hint: <page> (e.g. about, events, privacy)
---

# Migrate a page

Migrate the page `$ARGUMENTS` from the Astro site. If no page is given, show the [Pages] table
of `MIGRATION.md` with the pages that are `To do` and ask which one.

`MIGRATION.md` is the source of truth. Re-read it now; it wins over anything in this skill.

## 1. Check that the page can be migrated

- Find the page in the Pages table of `MIGRATION.md`.
- If its status is `Decisions pending`, **stop**: list the exact questions for Isaac (from the
  table and "Pending decisions"), suggest a page that is `To do`, and end.
- If it is `Done` or `Out of scope`, say so and end.
- Make sure you are on the `dev-astro-angular-migration` branch and the working tree is clean.
- Find the Astro repository (`lfae-website`). If you can't, ask the user for its path.

## 2. Read the sources

For this page, read (paths in the Pages table and in "Sources"):

- the Astro template (`src/templates/*Template.astro`) and its content (`src/content/**`), to
  know **what** the page contains;
- the old site's English text (`docs/audit/pages/<page>/content.md`), which is the text to use;
- the reference implementation here: the home (`src/app/public/pages/home-page/`), the shared
  components and the services in `src/app/core/`.

## 3. Plan, then wait for approval

Show the user a short plan, in their language:

- sections of the page and the component for each (reused or new);
- data: model and service needed (or the existing ones);
- every text, with its source (old site, Astro content translated, or **new**, which goes to
  "Texts to review"). Doctrinal or ministry copy is only copied; if missing, a placeholder;
- images needed (ask Isaac for missing photos; never invent them);
- the one or two places with motion, if any;
- the route and render mode.

**Wait for the user's OK before writing code.** If something needs a decision not written in
`MIGRATION.md`, ask instead of guessing.

## 4. Build

- Scaffold with the `new-page` skill when the route doesn't exist yet.
- Follow "Rules for every page" in `MIGRATION.md` and the conventions in `CLAUDE.md` (comments,
  member ordering, `TODO: i18n` on every string, tokens and color roles, no new colors).
- Use the `frontend-design` skill for the visual direction and the `accessibility` skill when in
  doubt. Check the "Gotchas" section of `MIGRATION.md` before debugging layout issues.

## 5. Check

Do everything in "Done means" of `MIGRATION.md`: lint, type check, build, screenshots at 360, 768
and 1280 px, reduced motion, keyboard, AXE with 0 violations, text over photos. Show the user the
screenshots and fix what fails before going on.

## 6. Close the session

- Update the page's row in the Pages table (`Done`, or `In progress` with what is left).
- Add every new text to "Texts to review" and every new decision to "Decisions".
- Commit with a Conventional Commit in English (`feat(<page>): add <page> page`), ending with the
  attribution line the environment asks for. Don't push unless the user asks.
- Tell the user, in their language, what was done, what was checked and what is left.
