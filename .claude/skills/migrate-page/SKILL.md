---
name: migrate-page
description: Migrate one page of the colleague's site (his Angular port of the Astro site lfae-website) into this project, following MIGRATION.md. Use when the user asks to migrate, port or rebuild one of his pages (about, events, churches, ceape, resources, give, contact, privacy, terms, 404). Temporary: deleted with MIGRATION.md.
argument-hint: <page> (e.g. about, events, privacy)
---

# Migrate a page

Migrate the page `$ARGUMENTS` from the colleague's project. If no page is given, show the Pages
table of `MIGRATION.md` with the pages that are `To do` and ask which one.

`MIGRATION.md` is the source of truth. Re-read it now; it wins over anything in this skill.

## 1. Check that the page can be migrated

- Find the page in the Pages table of `MIGRATION.md`.
- If its status is `Decisions pending`, **stop**: list the exact questions for Isaac (from the
  table and "Pending decisions"), suggest a page that is `To do`, and end.
- If it is `Done` or `Out of scope`, say so and end.
- Make sure you are on the `dev-astro-angular-migration` branch and the working tree is clean.
- Find the colleague's **Angular project** (the main source) and the Astro repository
  (`lfae-website`, for `docs/audit`). If you can't find them, ask the user for their paths.

## 2. Read the sources

For this page, read:

- in his **Angular project**: the page component, its data (models, services, JSON or YAML) and
  its texts. The Pages table uses the Astro names (`AboutTemplate`, `pages/about.yaml`…): find the
  Angular equivalent. Use them to know **what** the page contains, never **how** it is built;
- the old site's English text (`docs/audit/pages/<page>/content.md` in the Astro repository),
  which is the text to use;
- the reference implementation here: the home (`src/app/public/pages/home-page/`), the shared
  components and the services in `src/app/core/`.

## 3. Plan, then wait for approval

Show the user a short plan, in their language:

- sections of the page and the component for each (reused or new);
- data: model and service needed (or the existing ones), and what is reused from his project
  (data, models, pure helpers) and how it is adapted to this project's conventions;
- every text, with its source (old site, his content translated, or **new**, which goes to
  "Texts to review"). Doctrinal or ministry copy is only copied; if missing, a placeholder;
- images needed (ask Isaac for missing photos; never invent them);
- the one or two places with motion, if any;
- the route and render mode.

**Wait for the user's OK before writing code.** If something needs a decision not written in
`MIGRATION.md`, ask instead of guessing.

## 4. Build

- Scaffold with the `new-page` skill when the route doesn't exist yet.
- Follow "Rules for every page" in `MIGRATION.md` and the conventions in `CLAUDE.md` (comments,
  member ordering, `TODO: i18n` on every string, tokens and color roles, no new colors). Never
  copy his components, templates or styles 1:1, even though they are Angular too.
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
