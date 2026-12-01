# Migration guide: the colleague's site → this project

> **Temporary file.** It only lives on the `dev-angular-site-migration` branch, which is merged
> into `main` only when the whole migration is finished. The last task of the checklist deletes
> this file, the `migrate-page` skill and the `@MIGRATION.md` line in `CLAUDE.md`.

`CLAUDE.md` imports this file, so Claude Code reads it in every session on this branch.
Everything in `CLAUDE.md` still applies; where this file is more specific, it wins.

> **Change (29 Nov 2026): the source is now the colleague's Angular project.** He ported his
> Astro site to Angular, so pages are migrated from **his Angular project** into this one. The
> Astro names in this guide (templates, YAML files, `docs/audit`) stay as references: find the
> equivalent in his Angular project, and use the Astro repository only for what his project
> doesn't have (e.g. `docs/audit` with the old site's English text). Being Angular too doesn't
> change the rules: pages are **rebuilt with this project's patterns**, never copied 1:1.

## Start here

### For the person migrating

1. Have your **Angular project** (the Angular version of the site) on your machine, ideally next
   to this one. Keep the Astro repository (`lfae-website`) too: `docs/audit` lives there.
2. Open Claude Code in **this** repository, on the `dev-angular-site-migration` branch, with
   `pnpm start` running.
3. Type `/migrate-page <page>`, for example `/migrate-page about`. Claude reads this guide and
   your project's sources, **shows you a plan and waits for your OK**, builds the page, checks it,
   updates the [Pages](#pages) table and commits.
4. One page per session. Review the screenshots it shows you before saying OK to the commit.
5. If Claude says a page has **pending decisions**, send the listed questions to Isaac and pick
   another page meanwhile.

### For Claude (rules of the session)

- Plan first: list sections, components, data, texts (with the source of each) and images, and
  **wait for approval before writing code**.
- One page per session. Never rebuild the home or the layout; follow them.
- Never take a design or content decision that isn't written here: **stop and list the questions
  for Isaac**. New decisions go into this file (in [Decisions](#decisions)), never only in chat.
- Never change the decisions in this file, never write doctrinal or ministry copy (see
  [Text](#text)), never invent facts, dates, names, addresses or numbers.
- End the session by updating the [Pages](#pages) status, adding any new text to
  [Texts to review](#texts-to-review) and committing.

## Who does what

- **The colleague** (owner of the Astro site, now ported by him to Angular) migrates **his whole
  site** into this project, page by page.
- **Isaac** (owner of this repository) and Claude prepared the ground: these guidelines, the base
  changes (shared components, tokens, patterns), **the home page as the reference page** and
  **the layout** (navbar, mobile menu, footer). Isaac answers every pending decision.

## Sources

**Main source: the colleague's Angular project.** Ask him (or the user) for its path. Its page
components, data (models, services, JSON or YAML) and texts replace the Astro files below; the
Astro names are kept because the table in [Pages](#pages) uses them.

| What                                  | Where in the Astro repository (`lfae-website`)                |
| ------------------------------------- | ------------------------------------------------------------- |
| Page templates                        | `src/templates/*Template.astro` (find the Angular equivalent) |
| Content (churches, events, pages…)    | `src/content/**/*.yaml` (find the Angular equivalent)         |
| UI strings (PT/ES only)               | `src/i18n/ui/es.ts`                                           |
| Original English text of the old site | `docs/audit/pages/*/content.md`                               |
| Astro decisions (for context only)    | `DECISIONS.md`, `REVIEW.md`                                   |
| Live Astro version                    | https://lfae-website.jvcm1598.workers.dev/es/                 |

Use the colleague's project to know **what** a page contains and as the source of its data and
texts, never **how** it looks or is built.

## Pages

Status: `To do` · `Decisions pending` (ask Isaac first) · `In progress` · `Done` · `Out of scope`.
Render mode goes in `app.routes.server.ts` (the `new-page` skill does it).

| Page              | Route                        | Render    | Sources (Astro names)                                                                             | Status           | Notes                                                                                                                                                                                                                                                                                  |
| ----------------- | ---------------------------- | --------- | ------------------------------------------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home              | `/`                          | Server    | `HomeTemplate`, `pages/home.yaml`                                                                 | Done (reference) | Built by Isaac and Claude. Don't rebuild it; follow it. See [Home](#home-the-reference-page)                                                                                                                                                                                           |
| About             | `/about`                     | Prerender | `ContentPageTemplate`, `pages/about.yaml`, `docs/audit/pages/about-us`                            | Done             | Welcome, mission, vision, values, statement of faith link, get connected, channels: the old site's English text word for word. His new "Our network" section is left out (ministry copy he wrote, not on the old site): ask Isaac. _Write to us_ is an email link until Contact exists |
| Beliefs           | `/about/beliefs`             | Prerender | `ContentPageTemplate`, `pages/beliefs.yaml`, `docs/audit/pages/about-us`                          | Done             | The ten-point statement of faith, word for word from the old site, bold words included. Not in the menus yet (last step)                                                                                                                                                               |
| Churches + detail | `/churches`, `/churches/:id` | Server    | `ChurchesTemplate`, `ChurchDetailTemplate`, `content/churches/*` (9 churches)                     | Done             | `ChurchService` with his 15 churches (6 without an address, see [Churches without an address](#churches-without-an-address)). Country filter, overview map, street maps, directions, what to expect, the church's events and other churches. Unknown ids answer 404                    |
| Events + detail   | `/events`, `/events/:id`     | Server    | `EventsTemplate`, `EventDetailTemplate`, `content/events/*`                                       | Done             | Built with `app-page-header`, `app-event-card` and `app-empty-state`. Unknown or past events answer 404. An event with a `churchId` links to its church                                                                                                                                |
| CEAPE             | `/ceape`                     | Prerender | `ProgramDetailTemplate`, `programs/ceape.yaml`, `docs/audit/pages/ceape`                          | Done             | The old site's English text, same headings and order. COE is written CODE (colleague's decision). Contacts as published. No video and no old CEAPE photos yet: ask Isaac                                                                                                               |
| Programs          | `/programs`                  | Prerender | the IVPT site (`institutovidaparatodos.org.br/en`)                                                | Done             | `ProgramService`: IVPT's English texts word for word, as a list that opens in place, with IVPT's logos. See [Programs (IVPT)](#programs-ivpt)                                                                                                                                          |
| Kingdom Investors | `/kingdom-investors`         | Prerender | IVPT's `/en/kingdom-investors` page                                                               | Done             | IVPT's English text word for word, the project's logo and a _Become an Investor_ button to the sign-up form. Linked from Programs and Offerings. See [Kingdom Investors](#kingdom-investors)                                                                                           |
| Resources         | `/resources`                 | Server    | `ResourcesTemplate`, `content/resources/*` (14 Drive folders)                                     | Done             | `ResourceService` with the 14 folders, titles as published (one corrected, see [Resources](#resources)). Grouped under four headings, no filter. Drive links open in a new tab. Before launch Isaac reviews the Drive sharing permissions                                              |
| Offerings (Give)  | `/offerings`                 | Prerender | `GiveTemplate`, `pages/give.yaml`, `content/giving/*`                                             | Done             | Stripe, MB WAY and SEPA transfer as the colleague's project, with copy buttons, a header with the colleague's photo and Luke 6:38, "Why make an offering?", who receives the offerings and the FAQ. Named **Offerings**, see [Offerings, not Give](#offerings-not-give)                |
| Contact us        | `/contact-us`                | Prerender | `ContactTemplate`, `pages/contact.yaml`, `worker/contact.ts`                                      | Done             | Form (Signal Forms, Turnstile) + `/forms/contact` endpoint in the Worker, see [Contact form](#contact-form). Renamed _Contact us_, see [Contact us](#contact-us)                                                                                                                       |
| Privacy, Terms    | `/privacy`, `/terms`         | Prerender | `pages/privacy.yaml`, `pages/terms.yaml`, `docs/audit/pages/privacy-policy`, `…/terms-of-service` | Done             | The old site's English text word for word (`app-legal-layout`, "On this page" list). Privacy sections 8 and 13 adapted, see [Legal pages](#legal-pages)                                                                                                                                |
| 404               | `**` (last route)            | Server    | `NotFoundTemplate`                                                                                | Done             | `main`'s page rebuilt with `app-page-header`, a home button and links to the main sections. Still answers HTTP 404; also shown for unknown events and churches                                                                                                                         |
| Photo gallery     | `/photo-gallery`             | Prerender | the old site's `/photo-gallery/` and the ministry's Drive                                         | Done             | `PhotoAlbumService`: one card per Drive conference folder, titled with the folder's name and shown with the old site's banner. Cards open the folder in a new tab. See [Photo gallery](#photo-gallery). In the navbar as _Gallery_                                                     |
| Frota CODE        | —                            | —         | —                                                                                                 | Out of scope     | Removed from the site (Astro decision): don't migrate it                                                                                                                                                                                                                               |

## Rules for every page

### Process

1. Scaffold with the `new-page` skill (route, title, render mode, page host classes).
2. Split the page into section components under `<page>/sections/`, like the home.
3. Rebuild with **this project's patterns, as the home does**. Never port the colleague's
   components or CSS 1:1 (Astro or Angular), and never copy his infrastructure: Cloudflare Worker,
   CSP, sitemap, ICS calendars, JSON-LD, `scripts/`, his i18n setup and route map, Sanity.
   **What can be reused** from his Angular project: data, models and pure helpers (e.g. date
   functions), adapted to this project's conventions (`CLAUDE.md`: `@Service()` with signals,
   `input()`/`output()`, explicit `public`/`protected`/`private`, files without the `.component`
   suffix, short English comments, English-only data).
4. Commit with Conventional Commits in English, e.g. `feat(events): add events page`.

### Styles and colors

- **This project's styles only:** `token.css`, `roles.css`, `controls.css`, `typography.css`,
  `VariantBase` and Tailwind utilities. **Don't** use the colleague's styles (Astro `tokens.css`
  or whatever his Angular project uses), his fonts (Outfit, Source Sans 3, Caveat Brush), his brand
  rules or the "LFA 2026 ID (proposal)" brand kit. None of them is official, and this project's
  styles take priority.
- Follow "Color roles and contrast" in `CLAUDE.md`: dark gold `tertiary` on light backgrounds,
  light gold `tertiary-light` on navy, `surface` controls on navy, and navy and `secondary` never
  on top of each other.
- **Don't add new colors or fonts.** If no token fits, ask Isaac.
- **Avoid the generic look** of the colleague's version (the `frontend-design` skill explains why): no
  identical bordered cards for everything, no `·` middle-dot meta strings ("Madrid · España"), no
  `→` arrows on links, no single word in a different font.
- Headings in sentence case. Text left-aligned; center only short quotations.
- Component CSS budget is 4 kB (error at 8 kB): prefer Tailwind utilities in templates.

### Text

- **English only**, the future default language. There is no i18n system yet: write strings in
  the templates and mark each one with `<!-- TODO: i18n -->` (or `// TODO: i18n` in TS),
  including `alt` texts and `aria-label`s.
- Take English text from `docs/audit/pages/*/content.md` (the old site) when it exists. Otherwise
  translate the Spanish Astro content into plain English.
- **Never write doctrinal or ministry copy yourself** (see "Content rule" in `CLAUDE.md`): the
  statement of faith, Bible quotations and the ministry's descriptions of itself are copied, never
  written. If a text is missing, leave a visible placeholder and a `TODO`.
- Bible quotations in English use the wording of the old site (the home quotes Matthew 24:14 in
  the King James wording). For future translations the Astro project chose ARC (PT) and RVR1960 (ES).
- Every text **you write** (labels, empty states, short descriptions) goes to
  [Texts to review](#texts-to-review), so a person checks it before launch.
- The donation page and its links are called **Offerings**; buttons that act say **Make an
  offering**. Never "Donate". (Was "Give": changed by the colleague, see
  [Offerings, not Give](#offerings-not-give).)
- **Immersion** is a site with short daily devotionals, one per weekday, by the ministry's leader,
  Pedro Dong. Don't show his name on the site for now. It is an external site: link to it, don't
  describe it. The Astro text describing it as an English-language immersion programme is
  **wrong**.

### Accessibility

The rules are in `CLAUDE.md` ("Accessibility Requirements"). The ones that are easiest to miss:

- Exactly one `<h1>` per page, headings in order.
- Targets of at least 44×44 px; nothing only on hover; nothing conveyed by color alone.
- Text over photos: measure it (see "Text over photos" in `CLAUDE.md`).
- External links: new tab, `rel="noopener noreferrer"` and sr-only "(opens in a new tab)".

### Data

There is no API yet for churches, events or other content. For each kind of content:

- an interface in `src/app/core/models/`, shaped like the Astro YAML but in English only (drop the
  `pt`/`es` maps);
- a service in `src/app/core/services/` (`@Service()`) that exposes the data as signals from a
  typed static array, with `// TODO: replace with the API (httpResource)`. Sample entries
  (`sample: true`) only show in dev mode, as in `EventService`.

Components only talk to the services, so swapping in the API later doesn't touch them.
`EventService` is the reference. Compute dates in services, never with `new Date()` in templates.

### Components

- Reuse the shared components first: `app-button`, `app-button-link`, `app-text-link`,
  `app-select`, `app-checkbox`, `app-carousel`, `app-event-card`, the `appIcon` and `appOverlay`
  directives. A link outside running text ("See all events", "Directions") is `app-text-link`:
  it handles new tabs, `mailto:`/`tel:` and the 44 px target.
- Every inner page starts with `app-page-header` (breadcrumbs, `<h1>`, intro, optional photo).
  Long text goes in a `<div class="prose">`, questions in `app-faq`, empty lists in
  `app-empty-state`. All four can be seen on `/dashboard/demo`.
- A component used by two pages goes to `src/app/shared/components/`.
- The navbar, mobile menu and footer are done. To add a page to the menus, edit only
  [site-links.ts](src/app/public/layout/site-links.ts).

### Animations

Follow "Animation and carousels" in `CLAUDE.md`. Per page, spend motion in **one or two places**
that matter, and keep the rest still. Hover and focus effects on cards are fine. No
fade-and-slide-up on every section. Everything must work and be readable with reduced motion.

### Images

- Optimize every photo before adding it: WebP, at most 1920 px wide for full-width photos and
  1200 px for the rest, **metadata stripped** (no GPS). Put them in `public/images/<page>/`.
- Use `NgOptimizedImage` with `width`/`height` (or `fill` inside a box with a fixed
  `aspect-ratio`). Only the page's main image gets `priority`. `sizes` accepts only `vw` values.
- `alt` describes the scene, never names people. Decorative images get `alt=""`.
- Photos of people from ministry events can be published: consent is collected through a form at
  each event. Ask Isaac before using photos from any other source.
- More ministry photos, logos and icons: ask Isaac (he keeps the photo library).
- Until Isaac sends more photos, inner pages may reuse the photos in `public/images/home/` and
  `public/images/events/` where they fit (see [Inner pages](#inner-pages)).

### Routing and scrolling

- `Server` for pages that show events or other changing data, `Prerender` for static pages.
- **Pages don't scroll themselves**: the layout has one scroll area with `<main>` and the footer.
  The page host is `flex grow flex-col bg-surface` (the `new-page` skill does it). A full-screen
  section uses `min-h-[calc(100dvh-var(--spacing-navbar))]`, like the home hero.

## Decisions

### Home: the reference page

Isaac reviewed the Astro home and redesigned it.

**Concept: "The words that light up."** The ministry's own line is _"The place to find the words
that make you feel the presence of God"_. The page's one memorable moment comes from it: as the
visitor scrolls, the words of Matthew 24:14 light up one by one. Everything else stays calm and
lets **real photos of people** carry the emotion.

```
1. Hero        full-bleed worship photo, navy overlay, heading, 2 buttons, crown
2. Mission     "Our mission is…" + Matthew 24:14, large and centered   ← signature moment
3. Vision      vision + the five values, next to a photo of young people reading
4. Events      the next three events as posters; on large screens the hovered one widens
5. Join us     photo album that drops into place + text + About us button
6. Programs    Immersion (featured, weekday row) and CEAPE (name and "Since 1998")
7. Resources   light panel with three icons
8. Give        navy band, gold crown with rings of light, melting into the footer
```

There is **no churches list** on the home: Isaac rejected it.

| Section   | Text                                                                                                                                                                                                                                                                                                  |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero      | Heading: _The place to find the words that make you feel the presence of God_ · Intro: _Follow the path of God_ · Buttons: _Find a church_ (`/churches`), _Upcoming events_ (`/events`)                                                                                                               |
| Mission   | _Our mission is to fulfil what Jesus laid down in His Word:_ · Quote: _"And this gospel of the kingdom shall be preached in all the world for a witness unto all nations; and then shall the end come."_ · Citation: _Matthew 24:14_                                                                  |
| Vision    | _Our vision is to disseminate the pure Word of God to every corner of the earth._ · _Our values are love, enthusiasm, excellence, inclusion and commitment in the service of God._                                                                                                                    |
| Events    | Heading: _Upcoming events_ · Link: _See all events_ (`/events`)                                                                                                                                                                                                                                       |
| Join us   | Heading: _Join us in sharing God's love and transforming lives across Europe._ · _Curious to know more about who we are and what we stand for? Learn about our story, our values, and the vision God has placed in our hearts._ · Button: _About us_ (`/about`)                                       |
| Programs  | Heading: _Training and tools_ · Immersion: _Daily devotionals_, a row of the seven weekdays with today highlighted, and the link _Read the devotionals_ (external, new tab) · CEAPE: _Since 1998_ (large) and _Missionary training in Torres Vedras, Portugal._ + link _Learn about CEAPE_ (`/ceape`) |
| Resources | Heading: _Resources for churches_ · _Hymns and lyrics, visual identity and conference materials, ready to use._ · Button: _See resources_ (`/resources`)                                                                                                                                              |
| Give      | Heading: _Support this work_ · _Your offering helps us preach the gospel and care for the churches across Europe._ · Button: _Give_ (`/offerings`) · _Questions about giving? Write to staff@lifeforall-europe.org_                                                                                   |

Immersion URL: https://oquetemosvistoeouvido.com.br/category/imersao/imersao-ingles/

| Section         | Motion                                                                                                                                                   |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero            | On load, the photo slowly zooms out (CSS keyframes). The crown drifts with the scroll. **The heading is not animated**: it's the LCP                     |
| Mission         | **Signature moment.** GSAP `SplitText`; each word goes from a muted color to `primary` and grows slightly while scrolling (scrubbed)                     |
| Events          | Posters rise like a curtain once. Large screens with a mouse: the hovered card widens a little, its veil sinks and the photo zooms out (transforms only) |
| Join us         | The photos drop into place and move at different speeds (subtle parallax)                                                                                |
| Programs, Give  | Hover and focus only (Give: the light grows while the button is hovered)                                                                                 |
| Everything else | Nothing                                                                                                                                                  |

Images: `public/images/home/` (`hero-worship`, `vision-youth-reading`, `join-sisters-embracing`,
`join-brothers-embracing`, `join-laughing`, `program-immersion`, `program-ceape`) and
`public/images/events/` (`madrid`, `porto`, `portugal`, `vaihingen`), already optimized.

Final review: done at 360, 768 and 1280 px, keyboard, reduced motion and AXE (0 violations).
The `web-design-guidelines` pass over the whole site was done on 29 Nov 2026: see
[Final review](#final-review).

### Layout: navbar, mobile menu and footer

Built by Isaac and Claude from Isaac's navbar and the Astro header, mobile menu and footer.

- **Links live in [site-links.ts](src/app/public/layout/site-links.ts)**, read by the navbar, the
  mobile menu and the footer, so they can't drift apart.
- **Navbar** (`lg` and up): logo, _Churches_, _Events_, _Programs_ (panel with CEAPE and
  Immersion), _Resources_, _About us_, the language (globe + code) and _Give_. Below `lg`: logo,
  _Give_ (from `sm`) and a _Menu_ button with a visible label.
- **Mobile menu**: a native modal `<dialog>` (focus stays inside, Esc closes, focus returns to
  _Menu_). Full screen on phones, a side sheet on tablets.
- **Footer**: the ministry line (_Churches and a Christian community across Europe proclaiming
  the gospel of the kingdom._, changed by the colleague on 30 Nov 2026, see
  [Contact us](#contact-us)), the email, the three
  channels, link columns, the legal line and the partners, on the darker `primary-active` navy.
- The Astro "Visit us on a Sunday" band is **left out on purpose**.
- **Languages**: the six languages are listed, but choosing one changes nothing until there is an
  i18n system (`SiteLanguageService`, `TODO: i18n`).

### Taken from the Astro decisions (still apply)

- Past events are never shown (`EventService` filters them).
- Frota CODE is removed. (The photo albums were out of scope; now built, see [Photo gallery](#photo-gallery).)
- Immersion is only an external link. CEAPE uses the old site's original text.
- Resources keep their titles as published; Drive permissions are reviewed before launch.
- Legal details (ACIP) only as already published. No per-church contact persons for now.

### Inner pages

Agreed with the colleague (29 Nov 2026), following the home:

- **`main` merged into this branch** (29 Nov 2026): the Workers deploy, the `API_BASE_URL`
  token, the vector flags and the basic 404 page are now here too.
- **Page header:** every inner page starts with one shared header: a compact navy band in the
  family of the home hero, with breadcrumbs, the `<h1>`, an optional intro and an optional photo.
  It is a shared component, built once and used by every page. _Changed by the colleague
  (29 Nov 2026):_ it is now **as tall as the home hero** (the screen minus the navbar) on every
  page, breadcrumbs at the top and the heading at the bottom, so all pages open the same way.
- **Photos:** reuse the home and events photos where they fit until Isaac sends more. Never the
  same photo twice on one page.
- **Order:** shared pieces first (page header, prose, FAQ, copy button, empty state, data
  services), then Events, Churches, About + Beliefs, CEAPE, Resources, Give, Contact, Privacy +
  Terms, 404, and last the menus (Beliefs and Contact in `site-links.ts`) and a review of the whole
  site, home included.
- **Events:** no "Add to calendar" (`.ics`): it is the colleague's infrastructure.
- **Process:** a short plan and the colleague's OK before each page; screenshots, commit and push
  after it.

### Contact form

Decided with the colleague (29 Nov 2026), who manages the Cloudflare and Resend accounts:

- The endpoint is **`POST /forms/contact`**, handled in `src/server.ts` (the Worker) before
  Angular, code in `src/server/contact.ts`. Not under `/api`: that belongs to the Spring Boot API,
  and the dev proxy sends every `/api` request there. Validation rules shared with the page live
  in `src/app/shared/utils/contact.ts`.
- It answers in the ProblemDetail shape (`code`, `detail`, `fieldErrors`), so `errorInterceptor`
  turns failures into `AppError` codes `CONTACT_UNAVAILABLE`, `CONTACT_CAPTCHA`,
  `CONTACT_SEND_FAILED` or `VALIDATION_ERROR`.
- **Worker secrets** (Cloudflare → Workers → `lfae-client` → Settings → Variables and Secrets,
  type _Secret_): `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `CONTACT_TO`
  (staff@lifeforall-europe.org), `CONTACT_FROM` (`Life for All Europe <site@lifeforall-europe.org>`,
  the domain must be verified in Resend). Without them the endpoint answers 503 and the page asks
  people to write to the email.
- The **Turnstile site key** is public and lives in `src/environments/environment.ts`; development
  uses Cloudflare's test key (`environment.development.ts`).
- `ng serve` doesn't run the Worker, so in development the form always shows its error message.
  To test the endpoint: put test values in `.dev.vars` (ignored by git), `pnpm build`, then
  `npx wrangler dev`. Turnstile's test secret is `1x0000000000000000000000000000000AA`.
- Signal Forms sets each field's `name` itself: adding `name="…"` to a `[formField]` is a
  build error (NG8022).
- No `<noscript>` inside components: Angular can't hydrate it, and the whole page breaks.

### Menus

Decided by the colleague (29 Nov 2026), replacing the navbar described in
[Layout](#layout-navbar-mobile-menu-and-footer):

- Navbar: _Churches_, _Events_, **_Programs_** (now a plain link to the `/programs` page, no panel),
  **_The ministry_** (a panel with _About us_, _Statement of faith_, _Contact_, _Resources_), the
  language and _Offerings_. _Resources_ is no longer a top-level link.
- The label stays **Programs** (Isaac's answer). The Programs page now exists, which was one of
  Isaac's pending decisions, so **Isaac should confirm it**.
- Footer: the "The ministry" column adds _Statement of faith_ and _Contact_.

### Programs (IVPT)

Decided by the colleague (29 Nov 2026), from his instructions:

- The page's content comes from the **Instituto Vida Para Todos** site, **English version**
  (https://www.institutovidaparatodos.org.br/en, written by IVPT itself), **word for word**, in the
  site's order. The texts were compared with the live site program by program when they were
  built. Never rewrite them.
- **IVPT** item: the text of IVPT's _Our Mission_ section. Then Missions Abroad, **GPC (Gospel
  Perfecting Center)** (IVPT's title for CEAPE; it links to `/ceape`), Colporting, ACO, BookExpo,
  TCS (Troops, Captains, Senior Stewards), PO Kids, Care Networks and Shepherding Team, Arvore da
  Vida Publishing House, Arvore da Vida Retreat Center (EAV). **Immersion** isn't on the IVPT
  site; the colleague decided to keep it, last, with the home's texts.
- GPC's _Where GPC Is Present_ is the list of the labels of IVPT's map, as published (uppercase).
- **Logos** from IVPT (in `public/images/programs/`, WebP, metadata stripped), on navy tiles
  because several are white. Colporting and TCS have no logo on the IVPT site.
- Layout: each program is a native `<details>` with its `<h2>` in the summary.

### Kingdom Investors

Asked for on 1 Dec 2026:

- A page at `/kingdom-investors` with the text of IVPT's English page
  (https://www.institutovidaparatodos.org.br/en/kingdom-investors) **word for word**, in its order,
  except its last line (_Take on your shares and get involved www.investidoresdoreino.com.br_),
  left out on request (1 Dec 2026): the button goes to the sign-up form instead.
- A **Become an Investor** button (the exact text asked for) to the sign-up form
  (https://forms.gle/Y4UAFgWA5sSx9dHX6), in the header and again at the end.
- An item on the Programs page (between the Publishing House and the Retreat Center, IVPT's
  order) and a short section on Offerings, both with two sentences of IVPT's text and a link to the
  page.
- Logos from the project's visual identity (a design system made for the project): the English lockup on
  the page and the mark on navy tiles. Its colours and fonts (Cinzel, Jost) are **not** used: this
  site's tokens apply.

### Legal pages

Decided by the colleague (29 Nov 2026):

- Privacy and Terms are the old site's English text **word for word** (checked word by word
  against `docs/audit` when they were built), in `app-legal-layout`.
- **Exception:** Privacy sections **8 (cookies)** and **13 (third parties)** use the colleague's
  adapted wording, translated and trimmed to what this site really uses: no own, advertising or
  analytics cookies; Turnstile only when the contact form is used; hosted by Cloudflare; messages
  delivered through Resend; church maps stored on the site. His lines about Cloudflare Web
  Analytics and YouTube embeds were left out (this site has neither). Isaac and a legal review
  must confirm them.
- To match section 8, the contact form loads Turnstile only when the visitor first moves into the
  form, not when the page opens.
- In-page links scroll the layout's scroll area themselves (`LegalLayout.goTo`): a plain `#id` link
  goes to the home page because of the base href, and the router only scrolls the window.

### Offerings, not Give

The colleague decided (29 Nov 2026) to call the donation **Offerings** instead of _Give_,
everywhere: the page title, the navbar, the mobile menu and the footer say _Offerings_; the home
band's button and the Stripe button say _Make an offering_ / _Make an offering online_; the home
line is _Questions about offerings?_. This replaces Isaac's rule "Give everywhere" and his home and
layout labels above, so **Isaac should confirm it** (see Texts to review).

### CODE, not COE

The colleague decided (29 Nov 2026) that the centre in Torres Vedras is always called **CODE**
(Centro da Obra de Deus na Europa), never COE, also where the old site's text says COE (e.g. the
CEAPE page). It matches the Churches page (_CODE – Torres Vedras_).

### Resources

Decided by the colleague (29 Nov 2026):

- Four groups, from his project: **Utilities**, **Music and hymns**, **Tools** and
  **Conferences**. His "Programs" group is called **Tools** here (only on the Resources page: the
  menu label stays _Programs_, see [Isaac's answers](#isaacs-answers)).
- The first of the two folders published as _European Conference 2025 – Genesis_ is really
  **European Conference 2026 – Exodo**.

### Photo gallery

Decided by the colleague (29 Nov 2026), replacing "out of scope":

- One card per folder in the ministry's Drive folder of conference photos
  (`1RIS5g0hhGltnrNJctki_S4_jTKeOar91`), newest first, titled with the **folder's name**, with the
  old site's banner for that conference (in `public/images/photos/`). The banner is decorative
  (`alt=""`): the title is HTML text.
- A card **opens the Drive folder in a new tab**, like Resources. No photos on the page itself:
  the old site's in-page viewer needed a Drive API key.
- Route `/photo-gallery`, as the old site; in the navbar as **Gallery**, between _Programs_ and
  _The ministry_ (also in the mobile menu), and in the footer's _Explore_ column.
- Each card's link is the one the colleague gave (29 Nov 2026); some point to a subfolder or
  another folder than the one listed in the Drive folder above. Use his links.
- The old _Conduzidos_ banner is **Captains & Troops 2024**. European Conference 2024 has no
  banner, so its card shows the crown on navy.

### Contact us

Decided by the colleague (30 Nov 2026):

- The Contact page is **Contact us** at **`/contact-us`** (heading, title, menus and footer). The
  old `/contact` answers 404: no redirects (see [Isaac's answers](#isaacs-answers)).
- Its intro: _If you are interested in getting to know us better, send us a message and we will
  contact you._ The ACIP line (_Life for All Europe is the public name of ACIP…_) is removed.
- Footer: the ministry line is now _Churches and a Christian community across Europe proclaiming
  the gospel of the kingdom._ (Isaac had confirmed the old one, so **Isaac should confirm it**).
  _Offerings_ (always in the navbar) and _A ministry of ACIP_ are removed from the footer.

### Churches without an address

Added by the colleague (30 Nov 2026): **Gijón, Solares, Castro Urdiales** (Spain) and **Modena,
Milan, Rome** (Italy), all on Sunday at 10:00.

- They have **no address and no street map**: instead of _Directions_, the list and the detail
  page show _Contact us for the address_, a link to `/contact-us?church=<id>`. The form opens with
  that church chosen in _Nearest church_.
- Their coordinates are the city centres, only to place the dot on the overview map.
- The maps follow the colleague's files (`make_map.py`, `churches-europe-map.webp`): the header
  image is his, and `overview-map.svg` was redrawn with Italy highlighted (see `churches-map.ts`).

### Isaac's answers

- The menu label stays **Programs** (not "Tools", even though the Astro owner renamed it).
- **No routes or redirects for the old live site's URLs** (`/about-us/`, `/offers/`,
  `/photo-gallery/`…) for now. Use only the routes in the [Pages](#pages) table.

### Pages that follow the colleague's project

Isaac agreed (29 Nov 2026) that **Beliefs, Churches, Give and Contact** follow what the
colleague's Angular project does. "Follow" means the same content, structure and behaviour; the
pages are still rebuilt with this project's patterns, styles and accessibility rules. Where this
conflicts with the rules above, this section wins for these four pages only.

- **Beliefs:** a separate page at `/about/beliefs`, linked from About. The ten-point statement of
  faith is copied from the old site's English text (`docs/audit/pages/about-us`), never written.
- **Churches:** the overview map is an inline SVG drawn at build time from Natural Earth data, as
  his project does (the `d3-geo`, `topojson-client` and `world-atlas` packages may be added).
  Church detail pages show his static street maps (OpenStreetMap, with attribution). **No
  Leaflet** and no map requests to third parties. The list and the detail pages show what his
  pages show.
  _Built (29 Nov 2026):_ the land and borders were drawn **once** with those packages into
  `public/images/churches/overview-map.svg`; the component places the dots with the same
  projection, so no map package or world data ships to the browser. To redraw the map, see the
  comment in `churches-map.ts`.
- **Give:** his three methods: online payment through Stripe (card, Multibanco and more), MB WAY
  (only in Portugal) and bank transfer (SEPA), with the details copied exactly from his project,
  including the copy buttons. The button is labelled **Make an offering online** (see
  [Offerings, not Give](#offerings-not-give)). The treasurer still has to check
  the IBAN, the phone number and the Stripe link (listed in [Texts to review](#texts-to-review)).
- **Contact:** the page and the form as his project, and the form is sent the way his project
  does it (an endpoint with Cloudflare Turnstile and Resend). Settled in
  [Contact form](#contact-form).

### Final review

Done on 29 Nov 2026, after every page was built:

- **AXE** on all 15 public routes at 1280 and 360 px (home, events and an event, churches and a
  church, about, beliefs, CEAPE, programs, resources, offerings, contact, privacy, terms, 404):
  **0 violations**, no sideways scroll, exactly one `<h1>` each. Also with the mobile menu and
  _The ministry_ panel open.
- **`web-design-guidelines`** over every public template and shared component. Fixed in the
  migrated pages: focus ring on links in `.prose`; contact form (email without spellcheck, limits
  in the "too long" messages, the whole consent line clickable); About's _Write to us_ now goes to
  `/contact`; Resources empty state; CEAPE contacts no longer break mid-number; `priority` on the
  Programs page's first photo; the events list no longer hides its posters while the page wakes up
  (its reveal was removed); legal pages' section links can be shared (`/privacy#section-8`).
- **For Isaac** (his layout, home and shared components, not changed here):
  - `.nav-link`, `.panel-link` (navbar), `.menu-link` and the language buttons (mobile menu),
    `.footer-link` and the footer's logo and email links, and _See all events_ on the home have
    no `focus-visible` style of their own (they rely on the browser's default outline, weak on
    navy).
  - Mobile menu: the scrolling `<dialog>` has no `overscroll-behavior: contain`; the language
    buttons use `aria-pressed` there but `aria-current` in the navbar.
  - Home: the events row animates `flex-grow` and `clip-path` (not compositor-only); the weekday
    chips in Programs are `text-sm` (14px, under the 16px minimum).
  - `app-event-card`: the date badge's month is `text-sm`; its focus ring uses `focus-within`
    (also shows on mouse clicks). `app-carousel`: _Previous_ / _Next_ could name what they move.
  - `/photos` (out of scope) is still `main`'s stub ("photo-gallery-page works!", no `<h1>`):
    remove the route or add a placeholder.
  - Nice to have: the churches country filter in the URL; `touch-action: manipulation` globally.

## Texts to review

Texts written without a source (not copied from the old site or approved by Isaac). Add yours
here; a person checks the list before launch.

- [x] Menus: _Explore_, _The ministry_, _In partnership with_, _Follow us_ (aria),
      _Skip to content_, _Menu_, _Close_, _Language_.
- [x] Home, Offerings: _Questions about offerings? Write to staff@lifeforall-europe.org_.
- [x] Page header: _Breadcrumb_ (aria), _Home_ (first crumb).
- [x] Events: _Conferences, gatherings and other activities._ (intro, from the Spanish), _There
      are no events scheduled right now_ and _Follow us on Instagram and YouTube to hear as soon as
      we announce the next one._ (empty state, from the Spanish), _When_, _Where_, _Registration_,
      _Register_, the header's alt text.
- [x] Events (Isaac): the header collage and the city photos added on 29 Nov 2026
      (`public/images/events/header`, `rome`, `stuttgart`, `valencia`, `porto-night`) aren't from
      the ministry's library: confirm their licences (some may need credit), and the watermarked
      `portugal.webp`.
- [x] Churches: _Addresses and meeting times of our churches. Come and visit us on a Sunday!_
      (intro, from the Spanish), _Filter by country_, _All countries_, _Showing N churches_,
      _Directions_, _Practical information_, _Services_, _Address_, _Sunday at 10:00_ (format),
      _What to expect_ and its text (from the Spanish), _For more information, write to…_,
      _Upcoming events at this church_, _Other churches_, _See all churches_, the map's label,
      the street map's alt text and the header map's alt text. Church names in English (_Church in Lisbon_…) and the CODE
      description, translated from his Portuguese.
- [x] About, Beliefs: _Read our statement of faith_, _Find a church_, _Write to us_, _About us_
      (breadcrumb and link), _Our statement of faith_ (page heading, from the old site's
      _OUR STATEMENT OF FAITH_), the photo alt texts.
- [ ] About (Isaac): the old site's About text has two errors, copied as published: _We welcome
      to Life For All Europe_ and _We’d love to meet you come visit us…_ (missing punctuation).
- [ ] About (Isaac): the vision is worded two ways. The home says _to disseminate the pure Word of
      God to every corner of the earth_, the old About page _to be an effective communication
      channel, spreading the pure Word of God through social media_. Matthew 24:14 is also quoted
      in two wordings (King James on the home, a shorter one on About). Pick one of each.
- [ ] About (Isaac): include the colleague's "Our network" section (ACIP, the cities, the
      partners)? It isn't on the old site, so it was left out.
- [x] CEAPE: _Since 1998_, _Location_, _Call Tarik_, _Call Josman_, _Email CEAPE_, _CEAPE at a
      glance_ (aria), the photo alt texts.
- [ ] CEAPE (Isaac): the presentation video (a YouTube link, or the old MP4 files) and photos of
      the facilities. The old CEAPE photos aren't available locally, and some show minors.
- [x] Resources: the intro (from the home), the group names, _(Google Drive, opens in a new tab)_,
      and the folder descriptions translated from the colleague's project.
- [ ] Offerings (Isaac): confirm the rename from _Give_ to _Offerings_ / _Make an offering_ in the
      navbar, mobile menu, footer and home ([Offerings, not Give](#offerings-not-give)).
- [x] Offerings: the intro, _Ways to make an offering_, _Card, Multibanco and more_, _Online
      payment through Stripe._, _Only in Portugal._, _Beneficiary_, _Number_, _Make an offering
      online_, _Why make an offering?_ and its paragraph, _Who receives the offerings_ and its two
      paragraphs, _Questions_ and the three FAQ items (all translated from the colleague's
      project), _Copy number_, _Copy IBAN_, _Copied_, _Couldn't copy: select the text instead._
- [x] Contact: the form labels, the error messages and summary, _Send a message_, _Sending…_, the
      success and failure messages, _Leave this field empty_ (hidden), _General email_, _Follow
      us_ and the side text (translated from the colleague's project).
- [x] Contact us: _Contact us_ (heading and links), _Contact us for the address_ (churches),
      the new intro and the new footer line (the colleague's wording, 30 Nov 2026).
- [ ] Contact (colleague): verify lifeforall-europe.org in Resend, then send one real test message
      on the deployed site.
- [ ] Privacy (Isaac, legal review): sections 8 and 13 ([Legal pages](#legal-pages)). Also: the
      Worker has Cloudflare logs switched on (`observability.logs` in `wrangler.jsonc`); request
      logs can include IP addresses, so the policy may need to say so.
- [ ] Privacy and Terms (Isaac), copied as published: sections 9 and 10 of Privacy repeat the same
      paragraph; Privacy section 12 mentions a _Data Access/Deletion Request Form_ that doesn't
      exist; Terms section 2 mentions newsletters and Colportagem.
- [x] Legal pages: _On this page_, _Privacy policy_ and _Terms of service_ (headings in sentence
      case), _Effective date… Last updated…_ (intro).
- [ ] Menus (Isaac): the new navbar ([Menus](#menus)): _The ministry_ panel, _Programs_ as a page
      link, _Resources_ moved into the panel. New labels: _The ministry_ (navbar),
      _Statement of faith_.
- [x] 404: _It may have moved, or the address may contain a mistake._ (from the colleague's
      project), _Main sections_.
- [ ] Programs (Isaac): IVPT's texts name **Pedro Dong** (Captains, Senior Stewards, Publishing
      House) and Dong Yu Lan; they were kept as published by the colleague's decision, against
      the rule of not showing Pedro Dong's name. The Programs page says **GPC** where the menu,
      the home and `/ceape` say CEAPE. The IVPT logos and texts are used with the colleague's OK.
- [ ] Programs (colleague): _Immersion_ isn't on the IVPT site: the colleague decided to keep it.
- [ ] Kingdom Investors: _Become an Investor_ (title case, the exact text asked for), _Learn about
      Kingdom Investors_, the logo's alt text. IVPT's intro _Supporting the Expansion of the
      Gospel!_ is in title case as published.
- [ ] Kingdom Investors (Isaac): the English lockup in the visual identity is set in Cinzel, not
      the original logo's lettering (only the Portuguese logo is original): confirm it can be used.
- [x] Photo gallery: _Photo gallery_ (heading), _Photo albums are coming soon_ (empty state),
      _(Google Drive, opens in a new tab)_, _Gallery_ (navbar). Album titles are the Drive folders' names in English
      (_Captains & Troops_, _Connected Women_), while the banners say _CTC_, _Mulheres conectadas_.
- [x] Offerings (Isaac): the header verse, Luke 6:38, as the colleague sent it (30 Nov 2026). Its
      wording isn't King James, unlike Matthew 24:14 on the home. The header photo (hands and
      "thank you" in six languages) is his too: confirm its licence. Also the photo's alt text.
- [x] Give (treasurer): the IBAN, the MB WAY number and the Stripe link, copied from the
      colleague's project.

## Gotchas (learned while building the home)

- A `hidden` class on a component's host (`<app-button-link class="hidden sm:block">`) loses to
  the component's own `display` style. Wrap the component in a `<div class="hidden sm:block">`.
- The `ctrl-*` classes include `w-full`. On a native `<button class="ctrl-base …">` add `w-auto`.
- Panels of links opened with `appOverlay` need `[panelInTabOrder]="true"` (keyboard reaches them)
  and a named `<nav>` inside (CDK renders them at the end of `<body>`, outside the landmarks).
- After many edits to the same component the dev server's hot reload can go stale (e.g. a
  `viewChild` that stays `undefined`). Restart `pnpm start` before debugging further.
- **AXE on this machine:** Playwright's Chrome isn't installed and the browser pane can't reach
  other local ports. Copy `axe.min.js` to `public/__axe.min.js`, restart `pnpm start`, load it with
  a `<script src="/__axe.min.js">` and run `axe.run()`. Delete the file before committing.
- The GSAP lessons (oklch colors, `inline-block` for transforms, SplitText accessibility…) are in
  `CLAUDE.md` under "Animation and carousels".

## Done means

For every page:

1. `pnpm lint`, `npx tsc -p tsconfig.app.json --noEmit` and `pnpm build` (no budget errors) pass.
2. With `pnpm start` running, Playwright screenshots at **360, 768 and 1280 px**, and once more
   with **reduced motion** enabled. No horizontal scroll at 360 px.
3. **Keyboard**: every link and button is reachable with Tab, in a sensible order, with a visible
   focus ring.
4. **AXE: 0 violations.** Download it once (`npm pack axe-core` into a temporary folder and unzip
   it), load the local `axe.min.js` into the page with Playwright `addScriptTag({ path })` and run
   `axe.run()`. Also run it with menus and panels open.
5. Text over photos measured (see `CLAUDE.md`).
6. The [Pages](#pages) table and [Texts to review](#texts-to-review) are updated.

## Pending decisions (ask Isaac)

- [x] Beliefs: route, and separate page or part of About (follow the colleague's project).
- [x] Churches: map (Leaflet or static) and list design (follow the colleague's project).
- [x] Programs index: does it exist? (the colleague created `/programs`, see [Menus](#menus); Isaac to confirm)
- [x] Give: payment methods and their texts (follow the colleague's project).
- [x] Contact: backend endpoint for the form (follow the colleague's project).

## Before merging into `main`

- [ ] Every page in [Pages](#pages) is `Done` or `Out of scope`.
- [ ] Every item in [Texts to review](#texts-to-review) is checked.
- [ ] Delete this file, `.claude/skills/migrate-page/` and the `@MIGRATION.md` line in
      `CLAUDE.md`, then open the PR.
