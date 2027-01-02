# Design system (from the Home page)

The Home page (`src/app/public/pages/home-page/`) is the source of truth for the site's visual
identity. This file describes it so every other page can follow it. The rules in `CLAUDE.md`
(contrast roles, accessibility, motion) still apply and are not repeated in full here.

## Concept

**"The words that light up."** The home is calm, warm and readable first. Navy carries authority
and depth, gold is the light (always an accent, never a fill for large areas), and **real photos of
people** carry the emotion. Each page spends motion in one memorable place and keeps the rest
still. Sections breathe: generous padding, one idea per section, left-aligned text, large type.
Contemporary but not trendy; nothing competes with readability for older visitors.

Principles:

1. **Readable first**: 18 px body text, strong contrast, sentence-case headings, short lines.
2. **Navy and light bands**: the page alternates light sections with navy bands for rhythm.
3. **Gold is light**: gold marks accents (links on navy, icons, small labels, rules), never large
   backgrounds.
4. **Photos of people, framed softly**: rounded corners, navy veils for text over photos,
   polaroid frames for "family album" moments.
5. **One moment of motion** per page; everything works and reads without it.

## Color

Tokens live in `src/styles/token.css` (Tailwind `@theme`), roles in `src/styles/roles.css`.

| Token                | Value                    | Role on the home                                                                  |
| -------------------- | ------------------------ | --------------------------------------------------------------------------------- |
| `primary`            | `#153240` navy           | Text (`ink`), navy bands (events, give), featured card (Immersion), button fill   |
| `primary-active`     | `#072533` deep navy      | Footer; the give band melts into it                                               |
| `secondary`          | `#295765` blue-green     | Only as a soft light in gradients (give band corner glow)                         |
| `tertiary`           | `#8C6C33` dark gold      | Accents on light backgrounds: icons, the citation, "1998", small labels           |
| `tertiary-light`     | `#CFA761` light gold     | Accents on navy: intro line, links, event status, badges; the give rings and glow |
| `surface`            | `#F7F8F7` cool off-white | Page background and light bands; light text and controls on navy                  |
| `white`              | `#FFFFFF`                | Alternate light bands (vision, join, resources), card and polaroid fill           |
| `danger` / `success` | red / green (+ `-soft`)  | Status only (forms)                                                               |

Section background rhythm on the home: hero **navy photo** → mission **surface** → vision
**white** → events **navy** → join **white** → programs **surface** → resources **white** (with a
`primary/5` panel) → give **navy gradient** → footer **deep navy**.

Gradients:

- Photo veils: `bg-linear-to-t from-primary via-primary/92 to-primary/25`, and from the left on
  `md` (`md:bg-linear-to-r md:via-primary/70 md:to-primary/0`).
- Give band: navy with a `secondary` 55% radial glow from the top-left corner, a bottom fade to
  `primary-active`, and gold rings (`repeating-radial-gradient` of `tertiary-light` 22%).
- Join: a blurred `tertiary-light/30` halo behind the photo album.

**Light/dark mode:** the public site is light only for now. `token.css` defines a `.dark` class
(surface and ink) that nothing in the public site uses; no page follows `prefers-color-scheme`
yet. The plan to follow the system theme is in [Dark mode (plan)](#dark-mode-plan).

## Typography

Fonts: **Manrope** (variable) for display (`font-display`: headings, nav, quotes), **Fira Sans**
for text. Defined in `src/styles/typography.css` (`@layer base`):

| Element | Style                                                                  |
| ------- | ---------------------------------------------------------------------- |
| body    | Fira Sans, `text-lg` (18 px), `leading-relaxed`, `text-ink`            |
| h1      | Manrope `extrabold`, `text-4xl` → `sm:text-5xl` → `lg:text-6xl`, tight |
| h2      | Manrope `bold`, `text-2xl` → `sm:text-3xl`, tight                      |
| h3      | Manrope `bold`, `text-xl` → `sm:text-2xl`                              |
| h4      | Manrope `semibold`, `text-lg`                                          |
| all h   | `leading-tight`, `text-balance`; paragraphs `text-pretty`              |

Treatments on the home:

- **Intro line** under a heading: `text-xl md:text-2xl font-bold text-tertiary-light` (on navy).
- **Display statements**: larger h2 for emotional headings (`text-3xl sm:text-4xl lg:text-5xl`
  in join, `text-4xl sm:text-5xl` in give).
- **Quote**: Manrope `bold`, `text-3xl md:text-5xl`, centered (the only centered text), citation
  in `text-tertiary font-semibold`.
- **Big number**: Manrope `extrabold text-3xl sm:text-4xl text-tertiary` ("1998").
- Copy width: `max-w-prose` / `max-w-md`–`max-w-2xl`. Headings in sentence case.

## Spacing and layout

- **Container**: `mx-auto max-w-6xl px-6 md:px-12` (mission uses `max-w-5xl` for the quote).
- **Section padding**: `py-20 md:py-28` is the standard; emphasis sections go larger
  (`py-24 md:py-32` join, `py-24 md:py-36` mission). The resources section is `py-20` with its own
  panel padding (`p-8 md:p-12`).
- **Vertical rhythm inside sections**: `gap-6` (text blocks), `gap-8`–`gap-10` (heading to
  content), `gap-14`–`gap-16` between columns.
- **Grid**: two columns from `md` (`md:grid-cols-2`), feature grids `md:grid-cols-5` (3 + 2),
  three-up rows at `lg`.
- **Breakpoints**: Tailwind defaults (`sm` 640, `md` 768, `lg` 1024). The navbar switches at `lg`.

## Components

| Component         | Home usage and states                                                                                                                                                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button            | `app-button-link` / `app-button`, `size="large" rounded="medium"`. Navy fill on light, `surface` (filled or outline) on navy, `tertiary` (gold) for the offering CTA. Hover/active darken; focus ring 2 px of the role accent, offset 2 |
| Text link on navy | `text-tertiary-light underline underline-offset-4 hover:text-surface` ("See all events"); email link `underline decoration-tertiary-light underline-offset-4 hover:decoration-2`                                                        |
| Featured card     | `rounded-xl bg-primary text-surface overflow-hidden` (Immersion), photo on top or beside                                                                                                                                                |
| Card              | `rounded-xl bg-white ring-1 ring-primary/10 overflow-hidden` (CEAPE); photo zooms `group-hover:scale-105` over 500 ms                                                                                                                   |
| Panel             | `rounded-3xl bg-primary/5 ring-1 ring-primary/10 p-8 md:p-12` (resources)                                                                                                                                                               |
| Icon tile         | `rounded-2xl bg-white text-tertiary shadow-md ring-1 ring-primary/10`, 64–80 px, icon 36 px                                                                                                                                             |
| Pills             | `rounded-full px-3 py-1 font-semibold`: outline `ring-1 ring-surface/40` on navy, current one filled `bg-tertiary-light text-primary`                                                                                                   |
| Event card        | `app-event-card` (home): on navy, `border-surface/15 bg-surface/5`; the cover on top (3/2) with nothing over it, a poster (tall or wide) whole over itself out of focus, the faint crown without one; the text under it, gold status |
| Event row         | `app-event-row` (`/events`; on navy with `onDark` in a church's page, and on the home with one or two events): the cover, large, in its own shape (posters whole, never taller than the screen) and with nothing over it; the days, large, above the title beside it; covers alternate sides from `lg`, posters from `md`                                                                    |
| Carousel          | `app-carousel` with previous/next buttons, static row from `lg`                                                                                                                                                                         |
| Polaroid          | `rounded-md bg-white p-2.5 pb-8 shadow-xl ring-1 ring-primary/5`, slight tilt (−4°…+5°), straightens and lifts on hover                                                                                                                 |
| Nav link          | Manrope semibold `text-lg`, gold underline that scales in from the left on hover / current page (300 ms)                                                                                                                                |
| Footer link       | `text-base`, underline in light gold on hover                                                                                                                                                                                           |
| Icons             | Phosphor (regular), `appIcon`, 20–36 px, gold (`tertiary` on light, `tertiary-light` on navy), always decorative                                                                                                                        |

Forms do not appear on the home; the site's forms use `.form-input` (`rounded-md border-2
border-primary/70 bg-white`, navy focus ring).

## Visual details

- **Radius**: `rounded-xl` for photos and cards, `rounded-2xl` for tiles and poster cards,
  `rounded-3xl` for big panels, `rounded-md` for buttons and inputs, `rounded-full` for pills.
- **Shadows**: rare. `shadow-xl` (polaroids), `shadow-md` (icon tiles). Cards use rings, not
  shadows.
- **Borders**: hairline rings `ring-1 ring-primary/10` (light), `ring-surface/15`–`/40` (navy).
- **Photos**: real people, `object-cover`, rounded, aspect ratios 6/5, 4/3, 16/10, 3/4; text on
  photos always over a navy veil.
- **Brand mark**: the white crown, huge and faint (`opacity-[0.07]`) behind the hero, masked to
  fade towards the photo; in gold as the light source of the give band.

## Motion

All GSAP runs through `injectGsap()` (browser only, skipped with reduced motion, scrolls the
layout's scroll area). CSS motion sits in `@media (prefers-reduced-motion: no-preference)` or uses
`motion-reduce:` variants.

| Where       | What                                                                 | Type / trigger               | Timing and easing                                 |
| ----------- | -------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------- |
| Hero photo  | Slow zoom out from `scale(1.08)`                                     | CSS keyframes on load        | 8 s, `cubic-bezier(0.22, 1, 0.36, 1)`             |
| Hero crown  | Drifts down 30 % while the hero scrolls away                         | GSAP, scrubbed ScrollTrigger | `ease: none`, from `top top` to `bottom top`      |
| Mission     | **Signature**: words light up (muted → navy) and grow from 0.9 to 1  | GSAP SplitText, scrubbed     | stagger 0.1, `top 80%` → `bottom 45%`             |
| Events      | Cards rise like a curtain     (`clip-path` + 40 px)                    | GSAP once on scroll          | 0.9 s `power3.out`, stagger 0.12, start `top 85%` |
| Events (lg) | Hovered card widens, photo zooms to 105 %                            | CSS hover / focus            | 0.5–0.7 s `cubic-bezier(0.33, 1, 0.68, 1)`        |
| Events page | Photos grow from 90 % as they arrive and shrink to 94 % as they go   | GSAP, scrubbed               | `ease: none`, scrub 0.4, `top bottom` → `top 40%` |
| Back link   | "See all events": arrow moves 4 px left, 8 px while pressed         | CSS hover / active           | 0.2 s `ease-out`                                  |
| Event row   | Over the event: title underlined. Over its photo or title: photo zooms to 105 %  | CSS hover / focus            | 0.2–0.7 s `ease-out`                              |
| Join        | Polaroids drop into place, then move at different depths (parallax)  | GSAP, scrubbed               | `ease: none`                                      |
| Polaroids   | Straighten and lift 8 px on hover                                    | CSS transition               | 0.4 s `ease`                                      |
| Cards       | Photo zooms to 105 %                                                 | CSS `group-hover`            | 500 ms `ease-out`                                 |
| Give        | The light (rings) grows to 106 % while the CTA is hovered or focused | CSS `:has()`                 | 0.8 s `cubic-bezier(0.33, 1, 0.68, 1)`            |
| Nav         | Gold underline scales in                                             | CSS                          | 300 ms `ease-out`                                 |
| Controls    | Color changes                                                        | CSS                          | 200 ms `ease-in-out`                              |
| Pages       | Page-to-page View Transitions                                        | Router                       | browser default (off with reduced motion)         |

Reduced motion: every GSAP effect is skipped, CSS animations and transitions are off, and all
content is visible from the first paint (GSAP only animates **from** hidden).

## Shared building blocks (after the unification)

- Tokens: `token.css`, `roles.css`, `controls.css`, `typography.css`.
- Layout and component classes in `src/styles/components.css`: `.page-section`,
  `.page-container`, `.band-*`, `.card`, `.panel`, `.icon-tile`, `.polaroid`, `.photo-caption` (over the photo, on a navy veil), `.text-link`,
  `.text-link-on-dark`, `.prose`, `.form-input`, `.filter-chip`.
- Motion in `src/styles/utilities.css` (`.anim-photo-zoom`) and
  `src/app/shared/utils/motion.ts` (`driftOnScroll`).
- Components: `app-page-header` (the inner-page version of the hero; `compact` on the pages
  of churches and events, so what visitors come for shows at once; an event's `poster` goes whole beside the text, under it on small screens), `app-street-map`, `app-photo-viewer`, `appPhotoFraming` (the part of a cover chosen in the
  dashboard), `app-button(-link)`,
  `app-event-card` (home), `app-event-row` (`/events`, church pages), `app-carousel`, `app-faq`, `app-empty-state`, `app-copy-button`,
  `app-legal-layout`.

## Dashboard (option A, chosen Dec 2026)

The dashboard is used by young volunteers, so it can feel more like an app than the public site:
denser, quicker, with the same brand. The beige (`tertiary`) top bar goes away: gold is light,
never a large background.

- **Shell:** a fixed sidebar, 256 px wide, `primary-active` in both modes. At the top, the crown
  logo with "Life For All" and a small `tertiary-light` "Dashboard" label. At the bottom, a user
  card (a gold initial, the name and the role), then "View the website" and "Sign out" rows
  styled like the links: a text label is clearer than an icon alone. Links the user's role
  can't open are hidden (`visibleGroups` in `dashboard-links.ts`). Below `lg` the sidebar
  becomes a drawer opened from a top bar with a menu button.
- **Navigation:** two groups with a small label each (sentence case, not all caps).
  "Content": Home, Events, Churches, Invitation letters. "Settings": Languages and countries,
  Users and Activity (the last two only for owners). Links are 44 px tall, radius 10 px, icon
  plus label.
- **Active link (the one bold element):** a white 7% background, a gold icon and a 4 px
  `tertiary-light` bar on the left edge with a soft glow
  (`box-shadow: 0 0 14px 2px color-mix(in oklch, var(--color-tertiary-light) 55%, transparent)`).
  The glow is the only decoration in the shell; keep everything else quiet.
- **Content area:** the page `<h1>` in Manrope 800, 34 px, letter spacing -0.02em, a one-line
  description and the main action (primary button) on the same row. Filters are chips with a
  count ("Everyone 6", "Active 5": `app-chip-group`, styled by `.dash-chip`), plus a search box
  and, when one more axis is needed (role, person), a native `<select class="dash-input">`, so
  the chips stay few. Lists sit in
  one panel (`.dash-panel .dash-rows`, radius 16 px) with 1 px dividers between rows, not one
  card per item.
- **Rows:** avatar initials, name over email, a role pill, the status with a dot **and** a word
  (never color alone), and the secondary date after it, led by an icon when it says more
  (the Google logo by "Last signed in", a broken link for "Not linked to Google").
  A deactivated user shows a hollow dot and the word "Deactivated"; don't fade the row (faded
  text fails AA).
- **Lists to choose from:** a native `<select class="dash-input">` (its list is styled with
  `base-select`), or `app-combobox` when there are too many options to scroll, as it has a search.
- **On/off settings:** `<button role="switch" class="dash-switch">`, saved at once and confirmed by
  a toast, next to the state in words. See `languages-section`.
- **Role pills:** owner = `tertiary` text and 1 px `tertiary` border on the panel (a gold tint
  behind gold text drops below 4.5:1); editor = ink text and an ink border on `select`;
  contributor = ink text and a `muted` border. Classes: `.dash-pill .dash-pill-<role>`.
- **Forms in a dialog:** a native `<dialog>` opened with `showModal()` (`.dash-dialog`, a navy
  backdrop, a short fade and scale only without reduced motion), the title and a one-line hint at
  the top, a close button (`.dash-icon-button`), then the fields: a bold label, `.dash-input`, and
  the error under the field in `text-danger-text`. Choices with a description are radio cards.
  Cancel (outline) and the main action sit at the bottom right.
- **Locked fields** (a value that can't change here): gray, dashed box with a lock icon at the
  right, and a hint with a lock that says why. Locked radio cards: the chosen one keeps its fill and
  shows the lock; the others get a dashed border and muted text.
- **Confirmations:** `app-confirm-dialog` (a smaller `.dash-dialog`, `role="alertdialog"`) opens
  with the focus on Cancel. Actions that take access away confirm with a red
  `.dash-button-danger`; the rest with the primary button.
- **Row actions:** icon-only `.dash-icon-button`s in the last column, each for one dialog (pencil:
  edit the data; shield: access). Actions that run at once (sign out, deactivate…) never share a
  dialog with a form that waits for "Save changes": they get their own, as a list of rows with an
  icon, a title, one sentence and an outline button at the right (all as wide, `min-w-32`) (under the text on phones). The
  one that takes access away goes last, with its icon in `text-danger-text`.
- **Sign in with Google:** `.google-button` follows Google's branding rules, not our tokens:
  the four-color "G" (`googleLogo`), white with a gray border in both modes, pill-shaped.
  It is the only place Google's colors appear.
- **Logs** (Activity): lines grouped by day under an `h2` ("Today", "Yesterday", then the full
  date), each a sentence with the names in bold and the time at the right. Newer / Older buttons
  at the bottom page through them.
- **Toasts:** what a finished action did ("Ana's changes were saved.") and errors that belong to
  no form appear as a toast at the bottom right (full width on phones): a panel with a colored left
  border and an icon (check or warning), so color is never the only sign. Errors inside a dialog
  stay in the dialog.

## Dark mode (plan)

**Decision:** the site will follow the system theme (`prefers-color-scheme`) by default, with a
manual override (system, light, dark). It is rolled out in phases:

1. **Semantic tokens first.** Components read `page`, `panel`, `ink`, `muted`, `line`, `select`
   and `accent`, never `bg-white` or `text-primary` directly. Each mode only redefines those
   tokens.
2. **Dashboard first.** Dark mode is switched on for the dashboard layout only. The public site
   keeps its current colors until each section has its own dark design (the navy and light band
   rhythm, the veils over photos, the logos, and `tertiary`, which fails on dark backgrounds).
3. **Public site, page by page**, each one checked with AXE in both modes.

**Where it stands (Dec 2026):** steps 1 and 2 are done for the dashboard, following the system
only. The semantic tokens are in `token.css` (`bg-page`, `bg-panel`, `text-muted`, `border-line`,
`bg-select`, `text-accent`, `text-danger-text`, `text-success-text`). Their dark values apply
inside `.theme-system`, a class on the dashboard layout's host. In dark mode, `roles.css` turns
`role-primary` gold and `dashboard.css` recolors `.text-link`. The manual override (the inline
script and the variant below) is still to do: it is listed in [PENDING.md](PENDING.md).

Public site pieces shown inside the dashboard (the "Inner page pieces" on `/dashboard/demo`) go in
a `.theme-light` island: it puts the light token values back, and the dark overrides above skip
it (`:not(.theme-light *)`).

**Two traps with `color-mix(in oklch, …)`:** a color with hue 0 (as `oklch(100% 0 0)`) drags
every mix toward red, so plain white is written `#fff`. Mixing two far-apart hues (red into navy)
goes round the hue circle and comes out purple: mix those in `oklab`.

**How it switches (no flash with SSR):** with no choice stored, CSS alone follows the system
through the media query, so the server's HTML is already right. A stored choice (`localStorage`)
is applied as a `.light` or `.dark` class on `<html>` by a small inline script in `index.html`,
before the first paint. The Tailwind variant becomes:

```css
@custom-variant dark {
  @media (prefers-color-scheme: dark) {
    &:where(:not(.light, .light *)) {
      @slot;
    }
  }
  &:where(.dark, .dark *) {
    @slot;
  }
}
```

**Tokens used in the mockup** (contrast measured in the browser, December 2026):

| Token                | Light                                    | Dark                                         |
| -------------------- | ---------------------------------------- | -------------------------------------------- |
| `page`               | `surface` `#F7F8F7`                      | `#0C1E26` (the existing `.dark` surface)     |
| `panel`              | `#FFFFFF`                                | `#102833` (new)                              |
| `ink`                | `primary` `#153240`                      | `#EEF3F5`                                    |
| `muted`              | `primary` 68% into `page` = `#576C77`    | `ink` 70% into `page` = `#A3ACB1`            |
| `line` (dividers)    | `primary` at 12%                         | `ink` at 12%                                 |
| `select` (hover, on) | `secondary` 10% into `panel` = `#E8EDEF` | `secondary` 35% into `panel` = `#193844`     |
| `accent` (gold text) | `tertiary` `#8C6C33`                     | `tertiary-light` `#CFA761`                   |
| Primary button       | `primary` fill, white text               | `tertiary-light` fill, `primary-active` text |
| Sidebar              | `primary-active` `#072533`               | the same                                     |

All mixes are `color-mix(in oklch, …)`, except the dark alert backgrounds: `danger-soft` and
`success-soft` are their color 25% into `panel`, in `oklab` (ink on them: 11.2).

| Pair                         | Light | Dark |
| ---------------------------- | ----- | ---- |
| ink on panel                 | 13.4  | 13.7 |
| ink on page                  | 12.6  | 15.3 |
| muted on panel               | 5.5   | 6.6  |
| muted on page                | 5.2   | 7.4  |
| muted on select              | 4.7   | 5.4  |
| accent on panel              | 4.9   | 6.8  |
| primary button text          | 13.4  | 7.1  |
| sidebar text (`surface` 85%) | 12.5  | 12.5 |
| sidebar group label (70%)    | 7.4   | 7.4  |
| gold icon on the active link | 5.8   | 5.8  |

**Status colors and the rest:**

- `danger` and `success` fail as text on the dark panel (2.5 and 2.7), so dark mode uses
  `danger-light` (`#E48F86`, 6.2) and `success-light` (`#89B390`, 6.5), approved by Isaac in
  Dec 2026. Use them through `text-danger-text` / `text-success-text`, which switch by mode.
- Input borders must reach 3:1 against the panel: about `ink` 55% in light mode and 40% in dark
  mode (12% is only for decorative dividers).
- Focus rings: navy on light surfaces (12.6), `tertiary-light` on dark ones (6.8).
