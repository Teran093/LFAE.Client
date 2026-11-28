# Astro → Angular migration guide

> **Temporary file.** It only lives on the `dev-astro-angular-migration` branch, which is merged
> into `main` only when the whole migration is finished. The last task of the checklist deletes
> this file, together with the `@MIGRATION.md` line in `CLAUDE.md`.

## Who does what

- **The colleague** (owner of the Astro site, `lfae-website` repository) migrates **the whole
  Astro site** into this Angular project, page by page.
- **Isaac** (owner of this repository) and Claude prepare the ground: these guidelines, the base
  changes the migration needs (shared components, tokens, patterns) and **the home page, built
  as the reference page**. The home shows how pages must look, move and be structured here.

Everything in `CLAUDE.md` still applies. Where this file is more specific, it wins. Don't change
these decisions. When a page needs a design decision that isn't written here, **ask Isaac**
instead of guessing.

## How to migrate a page

1. Check the page's status in [Pages](#pages). If it says "decisions pending", ask Isaac first.
2. Read the Astro template and content (see [Sources](#sources)).
3. Scaffold it with the `new-page` skill (route, title, SSR render mode).
4. Rebuild it with **this project's patterns, as the home does**: shared components, tokens,
   images, animation rules and English text. Don't port Astro components or CSS 1:1.
5. Check it as described in [Done means](#done-means), and commit (Conventional Commits in
   English, e.g. `feat(events): add events page`).

## Sources

| What                                  | Where in `lfae-website`                       |
| ------------------------------------- | --------------------------------------------- |
| Page templates                        | `src/templates/*Template.astro`               |
| Content (churches, events, pages…)    | `src/content/**/*.yaml`                       |
| UI strings (PT/ES only)               | `src/i18n/ui/es.ts`                           |
| Original English text of the old site | `docs/audit/pages/*/content.md`               |
| Live Astro version                    | https://lfae-website.jvcm1598.workers.dev/es/ |

## General rules (every page)

### Don't copy the Astro infrastructure

Cloudflare Worker, CSP, sitemap, ICS calendars, JSON-LD, `scripts/`, the i18n route map and the
Astro content collections. This project has its own SSR server, router and future API.

### Styles and colors

- **This project's styles only:** `token.css`, `roles.css`, `controls.css`, `typography.css`,
  `VariantBase` and Tailwind utilities. **Don't** use the Astro `tokens.css`, its fonts (Outfit,
  Source Sans 3, Caveat Brush) or the "LFA 2026 ID (proposal)" brand kit. None of them is
  official, and this project's styles take priority.
- Follow "Color roles and contrast" in `CLAUDE.md`. In short: dark gold `tertiary` on light
  backgrounds, light gold `tertiary-light` on navy, `surface` controls on navy, and navy and
  `secondary` never on top of each other.
- **Don't add new colors or fonts.** If no token fits, ask Isaac.
- **Avoid the generic look** of the Astro version (the `frontend-design` skill explains why): no
  identical bordered cards for everything, no `·` middle-dot meta strings ("Madrid · España"), no
  `→` arrows on links, no single word in a different font.
- Component CSS budget is 4 kB (error at 8 kB): prefer Tailwind utilities in templates.

### Text

- **English only**, the future default language. There is no i18n system yet: write strings in
  the templates and mark each one with `<!-- TODO: i18n -->` (or `// TODO: i18n` in TS).
- Take English text from `docs/audit/pages/*/content.md` (the old site) when it exists. Otherwise
  translate the Spanish Astro content into plain English.
- **Never write doctrinal or ministry copy yourself** (see "Content rule" in `CLAUDE.md`): the
  statement of faith, Bible quotations and the ministry's descriptions of itself are copied, never
  written. If a text is missing, leave a visible placeholder and a `TODO`.
- The donation action is called **Give** everywhere (buttons, links, navbar). Never "Donate" or
  "Offer".
- **Immersion** is a page with short daily devotionals, one per weekday, by the ministry's leader,
  Pedro Dong. Don't show his name on the site for now. It is an external site: link to it, don't describe it. The Astro text describing it
  as an English-language immersion programme is **wrong**.

### Data

There is no API yet for churches, events or other content. For each kind of content:

- an interface in `src/app/core/models/`, shaped like the Astro YAML but in English only (drop the
  `pt`/`es` maps);
- a service in `src/app/core/services/` (`@Service()`) that exposes the data as signals from a
  typed static array, with `// TODO: replace with the API (httpResource)`. Skip `sample: true`
  entries.

Components only talk to the services, so swapping in the API later doesn't touch them.
`EventService` (built with the home) is the reference. Compute dates in services, never with
`new Date()` in templates.

### Components

- Reuse the shared components first: `app-button`, `app-button-link`, `app-select`,
  `app-checkbox`, `app-carousel`, `app-event-card`, the `appIcon` and `appOverlay` directives.
- Split each page into section components under `<page>/sections/`, like the home.
- A component used by two pages goes to `src/app/shared/components/`.

### Animations

Follow "Animation and carousels" in `CLAUDE.md`. Per page, spend motion in **one or two places**
that matter, and keep the rest still. Hover and focus effects on cards are fine. No
fade-and-slide-up on every section. Everything must work and be readable with reduced motion.

### Images

- Optimize every photo before adding it: WebP, at most 1920 px wide for full-width photos and
  1200 px for the rest, **metadata stripped** (no GPS). Put them in `public/images/<page>/`.
- Use `NgOptimizedImage` with `width`/`height` (or `fill` inside a box with a fixed
  `aspect-ratio`). Only the page's main image gets `priority`.
- `alt` describes the scene, never names people. Decorative images get `alt=""`.
- Photos of people from ministry events can be published: consent is collected through a form at
  each event. Ask Isaac before using photos from any other source.
- More ministry photos, logos and icons: ask Isaac (he keeps the photo library).

### Routing

Add every route to `app.routes.server.ts` (the `new-page` skill does it): `Server` for pages that
show events or other changing data, `Prerender` for static pages.

## Pages

| Astro page                         | Angular route      | Status                                                                                                                    |
| ---------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Home                               | `/`                | **Reference page, built by Isaac and Claude.** Don't rebuild it; follow it. Decisions in [Home](#home-the-reference-page) |
| About (`sobre-nosotros`)           | `/about`           | Migrate content                                                                                                           |
| Beliefs (`creencias`)              | not created yet    | **Decisions pending:** route and whether it's a separate page                                                             |
| Churches + church detail           | `/churches`        | **Decisions pending:** the map (`CLAUDE.md` plans Leaflet; Astro uses static maps) and the list design                    |
| Events + event detail              | `/events`          | Migrate content. Reuse `app-event-card` and `EventService`                                                                |
| Programs (`herramientas`) + detail | `/ceape`           | **Decisions pending:** whether a programs page exists. Immersion is only an external link                                 |
| Resources                          | `/resources`       | Migrate content                                                                                                           |
| Give (`ofrendar`)                  | `/offerings`       | **Decisions pending:** payment methods and their texts                                                                    |
| Contact                            | not created yet    | **Decisions pending:** the form needs a backend endpoint (the Astro one uses a Cloudflare Worker)                         |
| Privacy, Terms                     | not created yet    | Migrate content (legal text: copy it, never rewrite it). Use the routes `/privacy` and `/terms`: the footer links there   |
| 404                                | `**` (no page yet) | Migrate content                                                                                                           |
| Photo gallery                      | `/photos`          | Not in Astro. **Out of scope** for now                                                                                    |

## Home: the reference page

Isaac reviewed the Astro home and redesigned it. These decisions explain the reference page.

### Concept

**"The words that light up."** The ministry's own line is _"The place to find the words that
make you feel the presence of God"_. The page's one memorable moment comes from it: as the
visitor scrolls, the words of Matthew 24:14 light up one by one. Everything else stays calm and
lets **real photos of people** carry the emotion. Isaac wants to try this concept before
confirming it.

### Sections

```
1. Hero        full-bleed worship photo, navy overlay, heading, 2 buttons, crown
2. Mission     "Our mission is…" + Matthew 24:14, large and centered   ← signature moment
3. Vision      vision + the five values, next to a photo of young people reading
4. Events      upcoming events carousel (hidden when there are none)
5. Join us     collage of 2–3 photos with depth + text + About us button
6. Programs    Immersion (featured) and CEAPE
7. Resources   simple band
8. Give        navy band with the crown
```

There is **no churches list** on the home: Isaac rejected it. Text is left-aligned (easier for
older visitors), except the verse, which is centered like a quotation.

### Texts

| Section   | Text                                                                                                                                                                                                                                                                                                  |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero      | Heading: _The place to find the words that make you feel the presence of God_ · Intro: _Follow the path of God_ · Buttons: _Find a church_ (`/churches`), _Upcoming events_ (`/events`)                                                                                                               |
| Mission   | _Our mission is to fulfil what Jesus laid down in His Word:_ · Quote: _"And this gospel of the kingdom shall be preached in all the world for a witness unto all nations; and then shall the end come."_ · Citation: _Matthew 24:14_                                                                  |
| Vision    | _Our vision is to disseminate the pure Word of God to every corner of the earth._ · _Our values are love, enthusiasm, excellence, inclusion and commitment in the service of God._                                                                                                                    |
| Events    | Heading: _Upcoming events_ · Link: _See all events_ (`/events`)                                                                                                                                                                                                                                       |
| Join us   | Heading: _Join us in sharing God's love and transforming lives across Europe._ · _Curious to know more about who we are and what we stand for? Learn about our story, our values, and the vision God has placed in our hearts._ · Button: _About us_ (`/about`)                                       |
| Programs  | Heading: _Training and tools_ · Immersion: _Daily devotionals_, a row of the seven weekdays with today highlighted, and the link _Read the devotionals_ (external, new tab) · CEAPE: _Since 1998_ (large) and _Missionary training in Torres Vedras, Portugal._ + link _Learn about CEAPE_ (`/ceape`) |
| Resources | Heading: _Resources for churches_ · _Hymns and lyrics, visual identity and conference materials, ready to use._ · Button: _See resources_ (`/resources`)                                                                                                                                              |
| Give      | Heading: _Support this work_ · _Your offering helps us preach the gospel and care for the churches across Europe._ · Button: _Give_ (`/offerings`)                                                                                                                                                    |

Immersion URL: https://oquetemosvistoeouvido.com.br/category/imersao/imersao-ingles/

### Animations

| Section          | Motion                                                                                                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero             | On load, the photo slowly zooms out (scale 1.08 → 1, `transform` only). The crown drifts with the scroll. **The heading is not animated**: it's the LCP                                        |
| Mission          | **Signature moment.** The quote is split into words with GSAP `SplitText`; as the section scrolls through, each word goes from a muted color to `primary` (scrubbed). The muted color keeps AA |
| Join us          | Depth: the photos move at different speeds while scrolling (subtle parallax)                                                                                                                   |
| Events, programs | Hover and focus only                                                                                                                                                                           |
| Everything else  | Nothing                                                                                                                                                                                        |

### Images

All in `public/images/home/` (photos) and `public/images/events/` (city backgrounds for event
cards), already optimized: `hero-worship`, `vision-youth-reading`, `join-sisters-embracing`,
`join-brothers-embracing`, `join-laughing`, `program-immersion`, `program-ceape`, and
`madrid`, `porto`, `portugal`, `vaihingen`.

### Build steps (Isaac and Claude)

- [x] 1. `app-button-link` component
- [x] 2. Event model, data and `EventService`
- [x] 3. Hero
- [x] 4. Mission (signature animation). Reviewed by Isaac (softer word growth)
- [x] 5. Vision
- [x] 6. `app-carousel`, `app-event-card` and the events section
- [x] 7. Join us
- [x] 8. Programs
- [x] 9. Resources
- [x] 10. Give
- [ ] 11. Final review: 360px, 768px and 1280px; keyboard; reduced motion; AXE;
      `web-design-guidelines`

## Layout: navbar, mobile menu and footer

Built by Isaac and Claude, from Isaac's navbar and the Astro header, mobile menu and footer. Don't
rebuild them; add links in one place.

- **Links live in [site-links.ts](src/app/public/layout/site-links.ts)**: the navbar, the mobile
  menu and the footer all read from it, so they can't drift apart. To add a page to the menus,
  edit that file only.
- **Navbar** (`lg` and up): logo, _Churches · Events · Programs ▾ · Resources · About us_, the
  language (globe + code) and _Give_. _Programs_ opens a panel with CEAPE and Immersion
  (external). Below `lg`: logo, _Give_ (from `sm`) and a _Menu_ button with a visible label.
- **Mobile menu**: a native modal `<dialog>` (focus stays inside, Esc closes, focus returns to
  _Menu_). Full screen on phones, a side sheet on tablets. Big rows, _Give_ and the languages.
- **Footer**: the ministry line, the email, the three channels, link columns, the legal line and
  the partners. It is darker than the navy sections (`primary-active`) so it never merges with
  a navy band above it.
- **Scrolling**: the layout has one scroll area with `<main>` and the footer. Pages don't scroll
  themselves (host `flex grow flex-col`, as the `new-page` skill does) and get the footer for free.
- **Languages**: the six languages are listed, but choosing one changes nothing until there is
  an i18n system (`SiteLanguageService`, `TODO: i18n`).
- Gotcha: a `hidden` class on a component's host (e.g. `<app-button-link class="hidden">`) loses
  to the component's own `display` style. Wrap it in a `<div class="hidden …">` instead.

Pending, ask Isaac:

- [ ] Beliefs and Contact in the menus (under _About us_) once those pages are decided.
- [ ] The footer's ministry line is translated from the Astro footer: confirm it with the ministry.
- [ ] The Astro "Visit us on a Sunday" band above the footer: depends on the churches decisions.

## Done means

For every page or step:

1. `pnpm lint` passes.
2. `npx tsc -p tsconfig.app.json --noEmit` passes.
3. `pnpm build` passes, with no budget errors.
4. With `pnpm start` running, take Playwright screenshots at 360px and 1280px, and check the page
   with reduced motion enabled too.

## Before merging into `main`

- [ ] Every page in [Pages](#pages) is migrated or explicitly left out by Isaac.
- [ ] Delete this file and the `@MIGRATION.md` line in `CLAUDE.md`, then open the PR.
