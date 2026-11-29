# Design audit (against DESIGN_SYSTEM.md)

Every public route compared with the Home page's identity, on 29 Nov 2026, on the
`design-unification` branch. Severity: **high** (breaks the identity at a glance), **medium**
(visible inconsistency), **low** (code-level duplication or a detail).

The dashboard (`/dashboard/**`) is a separate private area with its own layout and is not part of
the public identity, so it is out of this audit.

## Shared by every inner page

| #   | Issue                                                                                                                                                                                                                          | Severity |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| S1  | Section padding is `py-16 md:py-20`; the home's rhythm is `py-20 md:py-28`. Pages feel denser than the home                                                                                                                    | high     |
| S2  | Every page body sits on one flat `surface` band; the home alternates `surface`, `white` and navy bands to give each section its own space                                                                                      | high     |
| S3  | The page header's photo is still; the home hero's photo slowly zooms out on load. The header's crown is static; the hero's crown drifts with the scroll                                                                        | medium   |
| S4  | The container (`mx-auto max-w-6xl px-6 md:px-12`) and the text-link styles are repeated inline in every template instead of shared classes                                                                                     | low      |
| S5  | Cards and panels are one-offs: `border-2 border-primary/15–20`, `bg-surface-hover`, `ring-primary/20` on `bg-surface`. The home's cards are `bg-white ring-1 ring-primary/10 rounded-xl`, its panel `bg-primary/5 rounded-3xl` | medium   |
| S6  | Navy feature cards use `rounded-2xl`; the home's featured card (Immersion) is `rounded-xl`                                                                                                                                     | low      |

## Shared components

| Component          | Issue                                                                                                                                                                                                             | Severity |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `app-page-header`  | S3 (no photo zoom, no crown drift). Container inline (S4)                                                                                                                                                         | medium   |
| `app-empty-state`  | `bg-surface-hover rounded-2xl` box: not a home pattern. The home's equivalent "callout" is the `panel` (resources)                                                                                                | medium   |
| `app-copy-button`  | Its own border/hover styles instead of the shared outline button (`ctrl-base … ctrl-outline`) used by every other secondary button                                                                                | medium   |
| `app-legal-layout` | S1, S4                                                                                                                                                                                                            | high     |
| `app-faq`          | Matches (hairline dividers, Manrope questions)                                                                                                                                                                    | —        |
| `app-event-card`   | Built for navy (its comment says so) but shown on a light band on two pages. Its own details (14 px month, `focus-within` ring) are Isaac's and appear on the home, so they are not changed here (see the report) | high     |

## Pages

| Route                        | Issues                                                                                                                                                                                                                        |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/` Home                     | Source of truth. Refactored only to use the shared classes (identical rendering)                                                                                                                                              |
| `/events`                    | S1, S4. **The posters sit on a light band**; on the home the same posters live on a navy band, which they are designed for (high)                                                                                             |
| `/events/:id`                | S1, S4. One flat band for facts, description and the back link (S2)                                                                                                                                                           |
| `/churches`                  | S1, S4                                                                                                                                                                                                                        |
| `/churches/:id`              | S1, S2 (practical information, what to expect, the church's events and other churches all on one band). The church's events use the poster cards on a light band (high). Map frame `rounded-2xl` vs photos `rounded-xl` (low) |
| `/about`                     | S1, S2 (welcome and the last three sections on the same band), S4. The navy mission band matches                                                                                                                              |
| `/about/beliefs`             | S1, S4                                                                                                                                                                                                                        |
| `/ceape`                     | S1, S4. Routine tiles `bg-surface-hover` (S5). Side panel `rounded-2xl` (S6). The "Join us" band and its buttons match the home's navy bands                                                                                  |
| `/programs`                  | S1. Items are `border-2 border-primary/15` boxes (S5); the home's cards are white with a hairline ring                                                                                                                        |
| `/resources`                 | S1, S4. Group icons on **navy** tiles; the home's icon tiles for the same resources are white with gold icons (medium)                                                                                                        |
| `/offerings`                 | S1, S2 (three sections on one band), S4. Featured panel `rounded-2xl` (S6). Light panels `bg-surface ring-primary/20` (S5)                                                                                                    |
| `/contact`                   | S1, S4. Side card `rounded-2xl` (S6)                                                                                                                                                                                          |
| `/privacy`, `/terms`         | S1 (through `app-legal-layout`)                                                                                                                                                                                               |
| `/programs`, `/ceape` motion | Within the budget: one moment each (CEAPE routine, Programs none)                                                                                                                                                             |
| `**` 404                     | S1, S4. Section links are `border-2 border-primary/20` boxes (S5), icons without the home's icon tile                                                                                                                         |
| `/photos`                    | Out of the migration's scope, but routed and live: still the generator's stub ("photo-gallery-page works!", no header, no `<h1>`): breaks the identity completely (high)                                                      |

## Motion review

- The home spends motion in one place per section and keeps the rest still. Inner pages follow
  that (About: values; CEAPE: routine; Churches: map dots). The only missing equivalents are the
  header's photo zoom and crown drift (S3).
- The events list once had the home's "curtain" reveal, but the posters there are visible on first
  paint, so animating them **from** hidden flashed the server-rendered posters while the page
  woke up. It stays off (see the report).
