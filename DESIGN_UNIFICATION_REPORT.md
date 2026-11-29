# Design unification report

Branch `design-unification` (from `dev-angular-site-migration`), 29 Nov 2026. Not pushed or
deployed. Companion documents: [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) (the rules) and
[DESIGN_AUDIT.md](DESIGN_AUDIT.md) (where each page started from).

## 1. The design system in short

The home page is the source of truth. Its identity, written down in `DESIGN_SYSTEM.md`:

- **Concept:** "The words that light up". Calm pages, real photos of people, and one memorable
  moment per page.
- **Color rhythm:** a page alternates full-width bands: navy photo hero → surface → white → navy →
  … → the deep navy footer. Text colors follow the roles in `roles.css` (dark gold on light, light
  gold on navy, navy and secondary never on top of each other).
- **Type:** Manrope (`font-display`) for headings, Fira Sans 18 px for body text, sentence case.
- **Layout:** a `max-w-6xl` container with `px-6 md:px-12`; sections use `py-20 md:py-28`.
- **Surfaces:** `rounded-xl` cards with a thin navy ring, a `rounded-3xl` light panel, white icon
  tiles with a gold icon, polaroid photos.
- **Motion:** on load the header photo zooms out slowly (8 s); the crown drifts while scrolling;
  hover zooms on photos. Nothing runs under reduced motion.

### What is now shared (instead of copied per page)

| Piece                              | Where                            | Used by                                                                                     |
| ---------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------- |
| `.page-container`, `.page-section` | `src/styles/components.css`      | home sections, every inner page, legal layout                                               |
| `.card`, `.panel`, `.icon-tile`    | `src/styles/components.css`      | home programs and resources, about, CEAPE, programs, offerings, 404, resources, empty state |
| `.polaroid` (+ hover)              | `src/styles/components.css`      | home "Join us"                                                                              |
| `.text-link`, `.text-link-on-dark` | `src/styles/components.css`      | events, churches, about, beliefs, programs, offerings, contact                              |
| `.anim-photo-zoom` + `photo-zoom`  | `src/styles/utilities.css`       | home hero, page header                                                                      |
| `driftOnScroll()`                  | `src/app/shared/utils/motion.ts` | home hero crown, page header crown                                                          |

The home was refactored to use these and **renders identically**: all 249 elements compared
before and after had the same computed box and styles (only the CSS animation's name changed).

## 2. Changes per page

| Page / component        | Commit               | What changed                                                                                                                                                                                                    |
| ----------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home                    | `59a52fd`            | Code only: uses the shared container, section, card, panel, icon tile, polaroid, photo zoom and crown drift. Looks the same.                                                                                    |
| `app-page-header`       | `fa924aa`            | The photo zooms out on load and the crown drifts while scrolling, like the home hero. Shared container.                                                                                                         |
| `app-empty-state`       | `fa924aa`            | The home's light panel with an icon tile, instead of a dashed box.                                                                                                                                              |
| `app-copy-button`       | `fa924aa`            | Same outline control as the home's buttons (`ctrl-*`), on light and on navy.                                                                                                                                    |
| `app-legal-layout`      | `fa924aa`            | Shared container and section rhythm.                                                                                                                                                                            |
| Events, event detail    | `5d3ad15`            | Home section rhythm; shared links.                                                                                                                                                                              |
| Churches, church detail | `ef80481`, `00b28e5` | Detail page in bands (surface → white → navy with the church's events → surface); `rounded-xl` frames for the maps; shared links. The street map loads first when the church has no header photo (LCP warning). |
| About                   | `2759209`            | Bands: white welcome, navy mission, two cards (statement of faith, get connected), white contact band.                                                                                                          |
| Beliefs                 | `2759209`            | Shared container, section and links.                                                                                                                                                                            |
| CEAPE                   | `5ec112c`            | Routine tiles as cards; `rounded-xl` aside; home rhythm.                                                                                                                                                        |
| Programs                | `5ec112c`, `9bea074` | Each program is a card; shared links; focus ring on the titles no longer clipped.                                                                                                                               |
| Resources               | `4bf553e`            | Group icons in the home's icon tiles; home rhythm.                                                                                                                                                              |
| Offerings               | `228cc96`            | Bands: ways (navy featured card + two cards), white "why / who", questions.                                                                                                                                     |
| Contact                 | `0fa4932`            | Home rhythm; `rounded-xl` navy card; shared links; the email never overflows on phones.                                                                                                                         |
| 404                     | `0aee665`            | The section links are cards with icon tiles, like the home's resources panel.                                                                                                                                   |
| Photo gallery           | `a2425f5`            | The generator stub ("works!", no `<h1>`) became a page header and an empty state.                                                                                                                               |

No route, link, form, SEO title or piece of copy was removed or reworded.

## 3. Judgment calls

1. **The events list stays on a light band.** The navy page header sits right above it, so a navy
   list band would merge with it. Navy is used further down instead (e.g. the church's events).
2. **The events list's curtain reveal stays off.** It hid the posters until GSAP loaded (a flash
   after SSR); it was removed in the final review and isn't brought back.
3. **Motion budget:** every inner page gets the header's photo zoom and crown drift (the home's
   hero motion, smaller), plus hover effects. No section reveals were added, so each page keeps one
   or two places with motion.
4. **The home's "See all events" link was not swapped** to `.text-link-on-dark`, because that
   would change its focus look, and the home must look the same.
5. **Isaac's components were left as they are:** navbar, mobile menu, footer, `app-event-card`,
   `app-carousel`. They already are the home's identity; the open points about them are listed in
   MIGRATION.md (Final review, "For Isaac").
6. **The Programs list keeps `max-w-4xl`**, narrower than the container, because its long texts
   read better that way.
7. **The empty state is a light panel on surface**, the home's resources panel, rather than a
   new style.
8. **The photo gallery placeholder adds two new texts** (_Photo gallery_, _Photo albums are coming
   soon_). They are listed in MIGRATION.md under Texts to review.
9. **No dark mode.** The home has none (the `.dark` tokens are unused), so the public site stays
   light only.
10. **The dashboard is out of scope**: it isn't part of the public identity, and it only has a home
    page and the demo playground.

## 4. What couldn't be unified, and why

- **Focus styles in the layout** (`.nav-link`, `.panel-link`, `.menu-link`, `.footer-link`, the
  language buttons) and on the home's "See all events": changing them changes the home and layout,
  which belong to Isaac and must look the same. Listed for him in MIGRATION.md.
- **`text-sm` on the home** (the weekday chips, the event card's month): under the 16 px rule, but
  changing it changes the home's look.
- **The home's events row** animates `flex-grow` and `clip-path` (not compositor-only): same
  reason.
- **Dashboard pages**: out of scope (see above).

## 5. Verification

- `pnpm lint`, `npx tsc -p tsconfig.app.json --noEmit` and `pnpm build` pass. No budget warnings;
  initial bundle 408.6 kB (budget 500 kB); 8 routes prerendered.
- **AXE:** 16 public routes × 1280, 768 and 360 px, with the program `<details>` open: **0
  violations**, no sideways scroll, exactly one `<h1>` on each.
- **Console:** no errors apart from the intended 404 document for an unknown URL. The
  NgOptimizedImage LCP warning on church pages without a header photo was fixed.
- **Reduced motion:** the photo zoom is inside `prefers-reduced-motion: no-preference`, and
  `injectGsap()` skips the crown drift, so pages are still with reduced motion.
- **Performance:** GSAP is now loaded on inner pages too (lazily, after the first paint) for the
  crown drift; it isn't in the initial bundle.
- Not done: screenshots (the browser pane was hidden). Layout was checked through computed styles
  and the band order of each page instead.

## 6. Suggested next steps

1. Isaac reviews the branch (screenshots at 360, 768 and 1280 px) and the judgment calls above.
2. Isaac decides on the layout focus styles and the `text-sm` items in section 4.
3. Merge `design-unification` into `dev-angular-site-migration` once approved.
4. When the dashboard grows, give it its own small design pass using the same tokens.
5. Nice to have: the churches country filter in the URL; `touch-action: manipulation` globally.
