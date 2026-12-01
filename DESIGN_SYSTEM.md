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

**Light/dark mode:** the public site is light only. `token.css` defines a `.dark` class (surface
and ink) that nothing in the public site uses; no page follows `prefers-color-scheme`.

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
| Poster card       | `app-event-card`: photo, navy veil, date badge `bg-primary/90 rounded-xl`, gold status                                                                                                                                                  |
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
| Events      | Posters rise like a curtain (`clip-path` + 40 px)                    | GSAP once on scroll          | 0.9 s `power3.out`, stagger 0.12, start `top 85%` |
| Events (lg) | Hovered poster widens, veil sinks, photo zooms out                   | CSS hover / focus            | 0.5–0.7 s `cubic-bezier(0.33, 1, 0.68, 1)`        |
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
  `.page-container`, `.band-*`, `.card`, `.panel`, `.icon-tile`, `.polaroid`, `.text-link`,
  `.text-link-on-dark`, `.prose`, `.form-input`, `.filter-chip`.
- Motion in `src/styles/utilities.css` (`.anim-photo-zoom`) and
  `src/app/shared/utils/motion.ts` (`driftOnScroll`).
- Components: `app-page-header` (the inner-page version of the hero), `app-button(-link)`,
  `app-event-card`, `app-carousel`, `app-faq`, `app-empty-state`, `app-copy-button`,
  `app-legal-layout`.
