# LFAE.Client

Angular 22 front end for **Life For All Europe (LFAE)**. It uses SSR with hydration (`@angular/ssr`, deployed to Cloudflare Workers), Tailwind CSS v4, Angular CDK and `@ng-icons`. The backend is a separate Spring Boot API on Cloud Run, reached through `/api/**`.

## Product context

Life For All Europe (LFAE) is an evangelical Christian ministry with churches in several European countries, mainly Portugal and Spain. The site has two areas: a public website and a private dashboard where the ministry manages the content shown on it.

### Identity

- **Who they are:** a Christian communication channel that spreads the Gospel of the Kingdom of God through digital platforms, social media and in-person gatherings. Visitors are invited to the ministry's events and to the gatherings of its churches across Europe.
- **Mission:** to fulfill Matthew 24:14 by spreading the Gospel of the Kingdom throughout the world as a testimony to all nations.
- **Vision:** to become an effective communication channel that spreads the pure Word of God through social media and digital platforms.
- **Core values:** Love, Enthusiasm, Excellence, Inclusion, Commitment.
- **Channels:** Instagram, YouTube and Spotify, which publish daily spiritual content. Inviting visitors to subscribe is a recurring call to action.
- **Contact:** staff@lifeforall-europe.org. A common goal of a visitor is to get connected with a local church community in their city.
- **Tone:** welcoming, inclusive, community-oriented and Christ-centered. Typical imagery shows young people reading devotionals together, messages given at the European Conference, and members embracing.
- **Content rule:** never write doctrinal or theological copy (statement of faith, Bible interpretations, the ministry's descriptions of itself). The ministry provides this text. Use clearly marked placeholders until it does. Never invent facts, dates, names, addresses or numbers either.

### Pages

Public area (`public/`, routes under `/`). All of them are built. The churches and events come from the API;
the rest comes from the old site and the colleague's (João's) port of it, migrated in Nov 2026.

| Page           | Route                          | Content                                                                                                     |
| -------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Home           | `/`                            | Landing page and the **reference page** for the visual identity (see `DESIGN_SYSTEM.md`).                   |
| Churches       | `/churches`, `/churches/:slug` | Country filter, an overview map (inline SVG, **no Leaflet**, no map requests to third parties), street maps |
| Events         | `/events`, `/events/:slug`     | Published events that aren't over. One held at a church links to it, and shows on the church's page too     |
| Programs       | `/programs`                    | IVPT's programs, word for word from IVPT's English site, as `<details>` items                               |
| CEAPE          | `/ceape`                       | Missionary training in Torres Vedras: the old site's text                                                   |
| Resources      | `/resources`                   | Google Drive folders, in four groups. Titles as published                                                   |
| Offerings      | `/offerings`                   | Stripe, MB WAY and SEPA transfer, with copy buttons                                                         |
| About, Beliefs | `/about`, `/about/beliefs`     | Who the ministry is; the ten-point statement of faith                                                       |
| Contact us     | `/contact-us`                  | Form sent by the Worker (see [Contact form](#contact-form)). `?church=<slug>` preselects a church           |
| Photo gallery  | `/photo-gallery`               | One card per conference folder in the ministry's Drive; cards open the folder in a new tab                  |
| Privacy, Terms | `/privacy`, `/terms`           | Legal text, word for word, in `app-legal-layout`                                                            |
| 404            | `**`                           | Also shown (with HTTP 404) for unknown events and churches                                                  |

No routes or redirects for the old live site's URLs (`/about-us/`, `/offers/`…).

Dashboard (`dashboard/`, routes under `/dashboard`, auth required):

- Create and manage events.
- Create and manage the churches shown on the public site.
- Manage languages and countries.
- Manage the invitation letters for events.

Current status: the public site is built. The dashboard has its shell (sidebar, a drawer on small screens, dark mode that follows the system), a Google sign-in page, the "Languages and countries" page (everyone reads it, owners change it), the churches pages (list, form with photos, meeting types and trash), the events pages (list with a switch to publish each one, form with cover, publishing, duplicating and trash), and the Users and Activity pages (owners only); the other sections are "coming soon" stand-ins. Only the languages, countries, sign-in, users and activity APIs (`LanguageService`, `CountryService`, `AuthService`, `UserService`, `ActivityService`) and the dashboard's churches and events ones are wired up, plus the public churches and events: the public site's other content comes from static data in services (see [Data access](#data-access)). Open tasks before launch (João) and the pages still to review (Isaac) are in [PENDING.md](PENDING.md). The domain names used in code and the API are in English (`event`, `church`, `language`, `country`, `invitationLetter`, `offering`).

### Audience and design direction

The site has to work for older adults, who visit and use it most, while also appealing to the teenagers and young people the church is now focused on. Aim for a balance: **simple to use, but modern and eye-catching**.

- Readable first: generous font sizes (body text at least 16px), strong contrast (WCAG AA as a minimum), clear headings and plenty of spacing.
- Obvious navigation: few top-level items, descriptive labels, large click and tap targets, and no actions hidden behind hover-only or gesture-only interactions.
- Headings in sentence case ("Upcoming events", not "Upcoming Events"). Text left-aligned; center only short quotations.
- Modern feel: bold photography, the brand tokens in `token.css`, subtle transitions, and a polished mobile layout. Respect `prefers-reduced-motion`, and never let visual effects hurt readability.
- The tone is warm and welcoming, contemporary but not trendy for its own sake. The ministry is evangelical and somewhat modern, but not edgy.
- The site is multilingual (Portuguese, Spanish, English, French, German, Italian). Keep UI strings ready for translation, and avoid layouts that break with longer text.

## Commands

Package manager is **pnpm** (`packageManager: pnpm@12`).

- `pnpm start`: dev server on http://localhost:4200. The dev configuration uses [proxy.conf.json](proxy.conf.json) to forward `/api/**` to `http://localhost:8080` (the backend must be running there).
- `pnpm build`: production build to `dist/LFAE.Client/` (browser + server bundles).
- `pnpm serve:ssr:LFAE.Client`: run the built app locally with `wrangler dev` (Workers runtime, http://localhost:8787). Build first.
- `pnpm deploy`: build and `wrangler deploy`. Production deploys run automatically through Workers Builds (config in [wrangler.jsonc](wrangler.jsonc)); allowed SSR hosts are in `security.allowedHosts` in angular.json.
- `pnpm lint`: ESLint over `src/**/*.ts` and `src/**/*.html`.
- `pnpm test`: Vitest through `@angular/build:unit-test` (jsdom). Schematics are set to `skipTests: true`, so write specs by hand; the sign-in specs (`auth.guard.spec.ts`, `auth.interceptor.spec.ts`) are the reference.
- `start:lan` and `build:test` call configurations `lan` and `test`, which do **not** exist in [angular.json](angular.json) yet. They fail until those configurations are added.

Production budgets: initial bundle 500kB warning / 1MB error; **component styles 4kB warning / 8kB error**. Put shared styles in `src/styles/`, not in component CSS.

## Architecture

```
src/
  main.ts / main.server.ts / server.ts   browser bootstrap, server bootstrap, Workers fetch handler
  app/
    app.config.ts            router, hydration, HttpClient + errorInterceptor, GlobalErrorHandler
    app.config.server.ts     merges server rendering + serverRoutes
    app.routes.ts            '' -> public/public.routes, 'dashboard' -> dashboard/dashboard.routes (lazy)
    app.routes.server.ts     per-route render mode (Prerender / Server / Client)
    core/                    app-wide singletons: errors/, interceptors/, services/ (+ guards/, models/ by schematic)
    public/                  public site: layout/ (PublicLayout, Navbar) + pages/*-page
    dashboard/               private area: layout/ (DashboardLayout, DashboardSidebar, DashboardDrawer) + pages/
    shared/                  reusable UI: components/, directives/, bases/, models/, utils/, icons/
  styles.css + styles/       global Tailwind layers and design tokens
```

### Routing and rendering

- Feature areas expose a `*_ROUTES` const (`PUBLIC_ROUTES`, `DASHBOARD_ROUTES`) with a layout component and lazily loaded child pages (`loadComponent`). Every route sets a `title` (`"<Page> | Life For All Europe"`, or `"<Page> • Dashboard | LFAE"`).
- **When you add a route, also add it to [app.routes.server.ts](src/app/app.routes.server.ts)**: `Prerender` for static pages, `Server` for pages whose content comes from the API, `Client` for the dashboard and auth-only pages.
- Each area ends its children with its own `'**'` 404 route (`NotFoundPage` in public, `DashboardNotFoundPage` in dashboard), so a 404 keeps that area's layout. Keep `'dashboard'` before `''` in [app.routes.ts](src/app/app.routes.ts).
- **Dashboard pages with a form** warn before losing what was typed: add `canDeactivate: [unsavedChangesGuard]` to the route and call `UnsavedChangesService.watch(() => hasChanges)` in the page's constructor. It covers links, "back", signing out and closing the tab. It must return `false` once saved, before navigating. `DashboardChurchPage` is the reference.
- `/dashboard/demo` is a dev-only playground for shared components, reachable only from the dashboard. It is not part of the product.
- `/dashboard/login` sits outside `DashboardLayout`; every other dashboard route is under the layout, which has `authGuard`. New dashboard pages go in the layout's `children`.

### Sign-in

The API (LFAE.Api) owns sign-in: Google proves who the person is, and its `users` table decides who gets in and with which role (`owner`, `editor`, `contributor`). Sessions are an `HttpOnly` cookie, so the client never sees a token.

- [AuthService](src/app/core/services/auth.service.ts): `GET /api/me` (who is signed in), `POST /api/logout`, and the page to reopen after signing in (`sessionStorage`; the API always lands on `/dashboard` and takes no "return to" address, which would be an open redirect).
- [authGuard](src/app/core/guards/auth.guard.ts) only decides what to show; the API checks the session and the role on every request. [authInterceptor](src/app/core/interceptors/auth.interceptor.ts) sends a 401 on a dashboard page to `/dashboard/login?error=expired`. A request whose caller handles 401 itself sets the `SKIP_AUTH_REDIRECT` context token.
- [roleGuard](src/app/core/guards/role.guard.ts) lets in only the roles in a route's `data.roles` (none: every signed-in user; `[]`: nobody) and sends the rest to `/dashboard`. It sits on the child route, so it runs after the layout's `authGuard` and the user is already loaded. Give the sidebar link the same `roles` in [dashboard-links.ts](src/app/dashboard/layout/dashboard-links.ts), so `visibleGroups` hides it.
- The sign-in button is a plain `href` to `/api/oauth2/authorization/google` (a full page load), never `routerLink`. The API sends refused sign-ins back to `/dashboard/login?error=no_access|failed`, and the Worker does the same with `unavailable` when the API is down.
- Writes need Spring's CSRF token: Angular copies the `XSRF-TOKEN` cookie into `X-XSRF-TOKEN` by itself, but never for URLs on another origin, so the API must stay on the site's origin (the Worker forwards `/api/**`).
- Locally, the dev proxy needs `"xfwd": true` (already in [proxy.conf.json](proxy.conf.json)) so Google returns to `localhost:4200`. LFAE.Api's README has the `.env` it needs.

### SSR caveats

Code runs on the server too. Guard browser-only APIs (`window`, `document`, `alert`, DOM measurement) with `isPlatformBrowser(PLATFORM_ID)` or `afterRenderEffect`/`afterNextRender`. For example, `IconDirective` renders only in `afterRenderEffect`.

### Error handling

- [error.interceptor.ts](src/app/core/interceptors/error.interceptor.ts) turns every `HttpErrorResponse` into an `AppError` ([app-error.ts](src/app/core/errors/app-error.ts)). It reads Spring Boot `ProblemDetail` bodies (`code`, `detail`, `fieldErrors`), falls back to HTTP status codes, and uses `NETWORK_ERROR` for status 0.
- [GlobalErrorHandler](src/app/core/errors/global-error-handler.ts) logs through `LoggerService` and notifies through `NotificationService`, skipping errors already `markAsHandled()`. If a component handles an `AppError` itself, call `markAsHandled()` so the user isn't notified twice.
- To add an error code, map it in `ERROR_I18N_KEYS`. i18n is still a mock: `NotificationService` uses hard-coded strings. Never `alert()`.
- **Toasts:** `NotificationService.success()` / `info()` / `showError()` show a toast in `app-toaster` (bottom right, in the dashboard layout and on the sign-in page, which confirms signing out with one; on the public site they are only logged). A success or a note (`info()`, neither good nor bad) closes itself after 6s (paused on hover or focus); an error waits for its close button. Messages about a form inside a modal `<dialog>` stay in the dialog: the page behind a modal is inert, so a toast there couldn't be closed.

### Data access

Services use `httpResource` for reads and `HttpClient` for writes, then call `.reload()` on the resource. [language.service.ts](src/app/core/services/language.service.ts) is the reference pattern. API URLs are built from the `API_BASE_URL` token ([api-base-url.ts](src/app/core/tokens/api-base-url.ts)): `''` everywhere (relative `/api/...`: the dev proxy or [the Worker](#the-worker-and-the-api) sends them on). `null` switches the API off: `httpResource` request functions return `undefined` (no request) and write methods return `throwError(backendUnavailableError)`. New singleton services use `@Service()` from `@angular/core`.

**Dashboard pages that show a list** call [`reloadOnReturn(resource, …)`](src/app/shared/utils/reload-on-return.ts) in the constructor: coming back to the tab after a minute or more loads the list again, and a failed reload keeps the old one. Never on data being edited in the page (e.g. `DashboardChurchPage`): it would replace what was typed.

**Public pages on the API** (`ChurchService` and `EventService` are the reference):

- The server renders them with the API's answer. The browser reuses it only if its URL is in the `filter` of `withHttpTransferCacheOptions` ([app.config.ts](src/app/app.config.ts)): the API marks every answer as not cacheable. Add only public URLs whose answer is the same for everyone.
- Prerendered pages (Contact us) must not ask at build time: the answer would stay in the page until the next build (see [`injectIsBuildTime`](src/app/shared/utils/build-time.ts)).
- When the API fails, show `app-content-unavailable` (the server answers 503), never the 404 page.
- The Worker may keep an answer for a day, so what expires is checked again on the page: `EventService` hides the events that ended since (the day ends in Lisbon, as in the API), and their pages show the 404.
- Street maps are fixed images, listed in [churches.ts](src/app/shared/utils/churches.ts) with the point they were drawn around. A church that has moved shows none. An event at a church shows its church's (`app-street-map`).

**Content without an API yet** (programs, resources, offerings, photo albums): an English-only interface in `core/models/` and a `@Service()` in `core/services/` that exposes a typed static array as signals, marked `// TODO: replace with the API (httpResource)`. Components only talk to the service, so swapping in the API later doesn't touch them. `ProgramService` is the reference. Compute dates in services, never with `new Date()` in templates.

### The Worker and the API

[api-proxy.ts](src/server/api-proxy.ts) runs in the Cloudflare Worker and sends `/api/**` to LFAE.Api on Cloud Run (`API_ORIGIN` in [wrangler.jsonc](wrangler.jsonc)), with the secret `API_WORKER_SECRET`. `ng serve` doesn't use it.

- **Public answers are kept in Workers KV** (`API_CACHE`): today the lists of churches and events, and each church and event. A new public endpoint goes in `CACHEABLE`, and only if its answer is the same for everyone.
- **Any write empties the cache**, except those in `PRIVATE_WRITES`. The change can take up to a minute to show everywhere. People signed in to the dashboard never get a kept answer.
- **While rendering a page**, a Worker can't call its own address: [SsrApiBackend](src/server/ssr-api-backend.ts) calls the proxy's code directly.
- To try it: put `API_ORIGIN` and `API_WORKER_SECRET` in `.dev.vars` (a local or mock API, never production's secret), `pnpm build`, then `npx wrangler dev`.

### Activity log

The API writes an activity log (sign-ins and every change made in the dashboard), shown on the Activity page (owners only) through `ActivityService`. **A feature that writes new lines to it must update [activity-labels.ts](src/app/dashboard/activity-labels.ts)** in the same change:

- A new action: add it to `ActivityAction` ([activity.ts](src/app/core/models/activity.ts)) and give it a sentence in `describeActivity` (the build fails until the `switch` covers it).
- A new target type (`event`, `church`…): add its noun to `TARGET_NOUNS` ("the event") and, if owners should filter by it, a chip to `ACTIVITY_KINDS`. Nothing fails without them: the line just reads with no noun.
- A new refusal reason for sign-ins: add it to `LoginRejectionReason` and `REJECTION_REASONS`.

### Contact form

- `POST /forms/contact` is handled by the Worker in [server.ts](src/server.ts) before Angular, with the code in [server/contact.ts](src/server/contact.ts). It is not under `/api`: that belongs to the Spring Boot API, and the dev proxy sends every `/api` request there. Validation rules shared with the page live in [utils/contact.ts](src/app/shared/utils/contact.ts).
- It checks Cloudflare Turnstile and sends the message through Resend. It answers in the ProblemDetail shape, so `errorInterceptor` turns failures into `CONTACT_UNAVAILABLE`, `CONTACT_CAPTCHA`, `CONTACT_SEND_FAILED` or `VALIDATION_ERROR`.
- Its secrets are listed in [wrangler.jsonc](wrangler.jsonc). Without them the endpoint answers 503 and the page points people to the email. The Turnstile **site key** is public and lives in `src/environments/`.
- `ng serve` doesn't run the Worker, so in development the form always shows its error message. To test the endpoint: put test values in `.dev.vars` (ignored by git), `pnpm build`, then `npx wrangler dev`. Turnstile's test secret is `1x0000000000000000000000000000000AA`.
- The page loads Turnstile only when the visitor first moves into the form, as the privacy policy (section 8) says.

### Shared UI system

- **Variant components** (`app-button`, `app-select`, `app-checkbox`, …) extend [VariantBase](src/app/shared/bases/variant-base.ts). It provides the `disabled`, `variant` (`primary|secondary|tertiary|surface`), `size`, `rounded` and `outline` inputs, plus `iconSize`. Build class lists with `buildVariantClasses({ ...this.variantConfig(), prefix: this.prefix, ... })` from [style-variants.ts](src/app/shared/utils/style-variants.ts). This yields `{prefix}-base role-{style} [{prefix}-outline] {prefix}-size-{size} rounded-*`.
- **Styling layers** (imported in order in [styles.css](src/styles.css)): `token.css` (Tailwind `@theme` colors and fonts; Manrope = `font-display`, Fira Sans = `font-sans`), `base`, `typography`, `components`, `utilities`, `roles.css` (`.role-*` classes set `--role-bg/-text/-border/-accent/...`), `controls.css` (`.ctrl-*` styles for button-like controls). To add a color role, add one block to `roles.css`; components read only `--role-*` variables.
- **Color roles and contrast:** every role meets WCAG AA (4.5:1) for its text. `surface` is a light control for dark backgrounds (navy navbar, hero), not for light pages. Pick colors by background:
  - **Light backgrounds** (surface, white): navy, secondary, `tertiary` (dark gold), `danger` and `success` as text or fills.
  - **Dark backgrounds** (navy, secondary): `surface` and `tertiary-light` (light gold) as text. Never `tertiary-light` on light backgrounds, nor `tertiary` on dark ones.
  - **Navy and secondary never go on top of each other** (1.7:1): with dark backgrounds, text is always light.
  - **Status:** `danger` / `success` for errors and confirmations; `danger-soft` / `success-soft` are their alert backgrounds. Don't use raw Tailwind palette colors (`red-500`, `green-700`…) for status.
- **Dashboard colors:** dashboard code uses the semantic tokens (`bg-page`, `bg-panel`, `text-ink`, `text-muted`, `border-line`, `bg-select`, `text-accent`), never `bg-white` or `text-primary`: they switch to dark values inside `.theme-system`. Shared dashboard classes (`.dash-page`, `.dash-title`, `.dash-panel`, `.dash-nav-link`…) are in `src/styles/dashboard.css`. See "Dark mode (plan)" in DESIGN_SYSTEM.md.
- **Icons**: use `<span appIcon="name" [size]="16"></span>` ([icon.directive.ts](src/app/shared/directives/icon.directive.ts)). Library icons must be registered in [ng-icon-list.ts](src/app/shared/models/ng-icon-list.ts) (Phosphor, Lucide, Tabler, Simple Icons). Custom SVGs go in `shared/icons/`, imported as text in [custom-icon-list.ts](src/app/shared/models/custom-icon-list.ts) (esbuild `.svg` loader plus [svg.d.ts](src/svg.d.ts)). SVGs should use `currentColor`.
- **Dates and times in the dashboard:** `app-date-field` (YYYY-MM-DD) and `app-time-field` (HH:mm), bound with `[formField]`: never `type="date"` or `type="time"`, whose lists can't be styled. A text they can't read stays in the box and makes the field invalid, with its own message. Lists with a text box extend `ComboboxBase`.
- **Dashboard form fields:** `app-text-field` (one line, or several with `[rows]`) and `app-radio-group` bring their label, hint and error; `app-field-message` puts the hint and error under the others (dates, times, selects). `EventForm` is the reference.
- **Trash and covers in the dashboard:** a trash page is `app-trash-view` with its `TrashConfig`; `app-move-to-trash-dialog` asks before moving a church or an event there; `app-cover-card` shows a cover with its buttons (`ChurchPhotos` and `EventCover` save it). The previews in `app-photo-framing-dialog` copy the shapes and veils of the compact header, `app-event-card` and `app-event-row`: change them together. Square and tall covers of events (`isPoster`) are never behind text nor cropped. Events in rows of three are `app-event-card`; one or two (a church's, or few on the home) are `app-event-row` with `[onDark]`.
- **Overlays**: `[appOverlay]="templateRef"` ([overlay.directive.ts](src/app/shared/directives/overlay.directive.ts)) wraps CDK Overlay for menus, selects and popovers. It supports click or hover, positioning, Escape/outside-click close, focus return and enter/leave transitions. Panels of links need `[panelInTabOrder]="true"` (so the keyboard reaches them) and a named `<nav>` inside (CDK renders them at the end of `<body>`, outside the landmarks).
- **Focus rings:** `.ctrl-*` controls, `.text-link` and `.prose` links draw their own. Any other link or button gets the `focus-ring` utility (navy, on light backgrounds) or `focus-ring-on-dark` (light gold, on navy). Never leave the browser's default: it is hard to see on navy.
- **Inner pages** start with `app-page-header` (breadcrumbs, the `<h1>`, intro, optional photo; as tall as the home hero, or shorter with `[compact]="true"` on pages whose content visitors come straight for, like the churches and the events). Long text goes in `<div class="prose">`, questions in `app-faq`, empty lists in `app-empty-state`, photos to see larger in `app-photo-viewer` (full screen, with zoom), covers from the dashboard with `[appPhotoFraming]="photo.framing"` (shows the part chosen in `app-photo-framing-dialog`; its previews copy the veil and shape of the compact header), links outside running text in `app-text-link` (it handles new tabs, `mailto:`/`tel:` and the 44px target). All of them can be seen on `/dashboard/demo`. The visual rules taken from the home (bands, cards, panels, spacing) are in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md); the shared classes are in `components.css`.

### Animation and carousels

Pick the tool by the kind of motion:

| Motion                                                                                | Tool                                                                                                     |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Scroll-driven or sequenced (reveals, parallax, pinned sections, hero intro, counters) | **GSAP** + ScrollTrigger, through `injectGsap()`                                                         |
| Hover and focus micro-interactions                                                    | Tailwind `transition-*` utilities, with `motion-reduce:` variants                                        |
| Elements entering or leaving (`@if`, `@for`)                                          | Angular `animate.enter` / `animate.leave`. Never `@angular/animations`: it is deprecated                 |
| Page-to-page navigation                                                               | View Transitions, already enabled with `withViewTransitions()` in [app.config.ts](src/app/app.config.ts) |
| Carousels and sliders                                                                 | **Embla**, through the `emblaCarousel` directive of `embla-carousel-angular`                             |

**GSAP rules:**

- Always go through `injectGsap()` from [gsap.ts](src/app/shared/utils/gsap.ts), called in the component's constructor. Never import `gsap` statically: `injectGsap()` loads it lazily and keeps it out of the initial bundle. It also runs only in the browser, skips everything when the user prefers reduced motion, scopes selectors to the component and reverts on destroy.
- In this app the **window never scrolls**: the public layout has one scroll area holding `<main>` (the page) and the footer. Pages don't scroll themselves: their host is `flex grow flex-col`. `injectGsap()` sets that scroll area as the ScrollTrigger scroller, so don't pass `scroller` yourself.
- Content must be visible without animation (SSR, reduced motion, no JS). Animate **from** hidden with `gsap.from()`. Never hide content with CSS or `opacity-0` classes waiting for GSAP to reveal it.
- Don't animate the LCP element (the hero heading or main image): it delays the page's first paint.
- A ScrollTrigger whose `start` is never reached stays hidden forever. Near the end of a page (e.g. a footer) the container may not scroll far enough for a start like `'top 80%'`: keep the default `'top bottom'` there.
- Spend motion where it matters: one memorable moment (e.g. the hero) and subtle reveals elsewhere. The same fade-and-slide-up on every section reads as generic.
- The `gsap-*` skills in `.claude/skills/` document the API. Their examples use React or Vue: in Angular, `injectGsap()` replaces `useGSAP()`.
- Animations that must start on the first paint (e.g. the hero photo's zoom) are CSS keyframes inside `@media (prefers-reduced-motion: no-preference)`: GSAP loads after the first paint, so it would make them jump.
- GSAP can't tween `oklch` colors (all the tokens): tween a CSS custom property instead (e.g. `--lit`) and mix the color in CSS with `color-mix()`. Use `fromTo()` for custom properties without a value of their own.
- Transforms (`scale`, `x`, `y`) are ignored on `inline` elements: make them `inline-block`.
- GSAP takes over an element's CSS `rotate`/`translate`/`scale`, so CSS hover effects on them stop working. Let GSAP move an outer wrapper and keep the CSS tilt and hover on an inner element (see the polaroids in `home-join`).
- Elements that animate in from the sides can make the page scroll sideways on phones: give their section `overflow-x-clip` (not `overflow-hidden`, which would break ScrollTrigger).
- `SplitText` (`injectGsap(setup, { splitText: true })`): put a plain copy of the text in `sr-only`, mark the animated copy `aria-hidden="true"` and split it with `aria: 'none'`. Elements created at runtime need `:host ::ng-deep` to be styled. See `home-mission`.

**Carousel rules:** no autoplay (WCAG 2.2.2), visible previous/next buttons (`app-button`) and keyboard support, not only swipe gestures. Slides render as a normal list on the server; Embla starts in the browser. Use the shared `app-carousel` (it already does all of this, including showing a slide that gets keyboard focus); give each projected slide `role="listitem"`.

**Text over photos:** AXE can't check it, so measure it. Hide the text, take a screenshot and check the brightest pixel behind it (the worst case). Strengthen the navy veil or the text weight until it passes.

**Don't add:** smooth-scroll libraries such as Lenis (they hijack native scrolling, which confuses older users and keyboard users), AOS or Rellax (abandoned).

### Content and text

- **English only for now**, the default language. There is no i18n system yet: write strings in the templates and mark each one with `<!-- TODO: i18n -->` (or `// TODO: i18n`), including `alt` texts and `aria-label`s. The language picker lists six languages but changes nothing yet (`SiteLanguageService`).
- **Copied texts are never rewritten:** the statement of faith, About, CEAPE and the legal pages (the old site's English text), Programs (IVPT's English site). Bible quotations in English use the old site's wording (Matthew 24:14 in King James on the home). Send changes to Isaac.
- **Names:** the donation page and its links are **Offerings**, and buttons that act say **Make an offering**: never "Donate" or "Give". The centre in Torres Vedras is **CODE**, never COE. **Immersion** is an external site of daily devotionals: link to it, don't describe it.
- **Links:** every menu link lives in [site-links.ts](src/app/public/layout/site-links.ts), read by the navbar, the mobile menu and the footer, so they can't drift apart. Whether a link is external is decided once, in [utils/link.ts](src/app/shared/utils/link.ts).
- No identical bordered cards for everything, no `·` middle-dot meta strings ("Madrid · España"), no `→` arrows on links, no single word in a different font. Don't add colors or fonts: if no token fits, ask Isaac.

### Images

- Optimize every photo before adding it: WebP, at most 1920px wide for full-width photos and 1200px for the rest, **metadata stripped** (no GPS). Put them in `public/images/<page>/`.
- Use `NgOptimizedImage` with `width`/`height` (or `fill` inside a box with a fixed `aspect-ratio`). Only the page's main image gets `priority`. `sizes` accepts only `vw` values.
- `alt` describes the scene and never names people. Decorative images get `alt=""`. Never the same photo twice on one page.
- Photos of people from ministry events can be published (consent is collected at each event). Ask Isaac before using photos from any other source; he keeps the photo library.

### Gotchas

- A `hidden` class on a component's host (`<app-button-link class="hidden sm:block">`) loses to the component's own `display` style. Wrap the component in a `<div class="hidden sm:block">`.
- The `ctrl-*` classes include `w-full`. On a native `<button class="ctrl-base …">` add `w-auto`.
- Signal Forms sets each field's `name` itself: adding `name="…"` to a `[formField]` is a build error (NG8022).
- No `<noscript>` inside components: Angular can't hydrate it, and the whole page breaks.
- An in-page `#id` link goes to the home page because of the base href, and the router only scrolls the window: scroll the layout's scroll area yourself (see `LegalLayout.goTo`).
- After many edits to the same component the dev server's hot reload can go stale (e.g. a `viewChild` that stays `undefined`). Restart `pnpm start` before debugging further.

### Before finishing UI work

1. `pnpm lint`, `npx tsc -p tsconfig.app.json --noEmit` and `pnpm build` (no budget errors) pass.
2. Screenshots at **360, 768 and 1280px**, and once with **reduced motion**. No horizontal scroll at 360px.
3. **Keyboard:** every link and button is reachable with Tab, in a sensible order, with a visible focus ring.
4. **AXE: 0 violations**, also with menus and panels open. Get it with `npm pack axe-core` into a temporary folder and load `axe.min.js` with Playwright's `addScriptTag({ path })`. Playwright's own Chrome isn't installed on Isaac's machine: launch `playwright-core` with the system Chrome (`executablePath`).
5. Text over photos measured (see above).

### Conventions

- The CLI schematics put files in fixed places: components in `shared/components`, services, guards, interceptors and models in `core/`, directives and pipes in `shared/`. Page and layout components go under their feature folder (`public/`, `dashboard/`). Filenames have no `.component` suffix (`button.ts`, class `Button`). Components use external `.html`/`.css` files.
- **One folder per component**, named like the component (`page-header/page-header.ts`). Never put a component inside another component's folder, even if they are always used together. To group related components, create a folder named after the group and give each component its own folder inside it (e.g. `shared/components/legal/legal-layout/` and `legal/legal-section/`).
- Selector prefix is `app`: elements use kebab-case, directives use camelCase attributes.
- ESLint enforces explicit member accessibility (`public`/`protected`/`private` on every member), `member-ordering` (fields → constructor → methods), `curly`, and the Angular template accessibility rules.
- Prettier: `printWidth: 100`, Angular parser for HTML.
- All code comments, JSDoc and UI text MUST be in English, even when the conversation with the developer is in another language.

### Comments

Comments MUST be short and concise: one line in most cases. The reader to write for is a junior developer with about one year of experience.

- Explain **why** or **what for**, not what the code literally does. `// Increment i` is noise; `// Clicks inside the menu are not "outside clicks", so close it manually` is useful.
- Add a one-line `/** ... */` to every exported class, service, directive and component, and to inputs, outputs and public methods whose purpose isn't obvious from the name.
- Don't comment obvious code, and don't repeat the type or the name.
- **Exception:** a longer comment (a few lines) is allowed only when the code would confuse that junior developer: timing tricks (`requestAnimationFrame`, forced reflows), SSR or browser-only workarounds, CDK internals, or non-obvious business rules. Even then, keep it as short as it can be.
- When code changes, update or delete the comment that describes it. A wrong comment is worse than none.
- Format TODOs as `// TODO: <what is missing>`.

## Skills

The project ships these skills in [.claude/skills/](.claude/skills/) (sources and licenses in [SOURCES.md](.claude/skills/SOURCES.md)):

- `new-page`: scaffolds a page with its route, title and SSR render mode.
- `frontend-design`: visual direction for new or reworked UI. Brand and product rules in this file win over its defaults.
- `accessibility`, `seo`, `core-web-vitals`: WCAG 2.2, SEO and performance audits.
- `gsap-core`, `gsap-scrolltrigger`, `gsap-timeline`, `gsap-performance`, `gsap-plugins`: official GSAP guidance.

### Recommended skills

**`web-design-guidelines`** (Vercel) reviews UI code against 100+ UX and accessibility rules. It can't be included in this repository because its source has no license, so each developer installs it in their own user folder.

Before doing UI work, check whether `web-design-guidelines` is among your available skills. If it isn't, tell the developer once, explain what it's for, and offer to install it with these commands (Git Bash, macOS or Linux):

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/vercel-labs/agent-skills.git /tmp/agent-skills
git -C /tmp/agent-skills sparse-checkout set --no-cone '/skills/web-design-guidelines/'
mkdir -p ~/.claude/skills
cp -r /tmp/agent-skills/skills/web-design-guidelines ~/.claude/skills/
rm -rf /tmp/agent-skills
```

Install it only with the developer's approval. Claude Code picks it up in the next session.

---

You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the default in Angular v22+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.
- Every page has exactly one `<h1>` and headings in order (no skipped levels). The public layout already provides the landmarks and the "Skip to content" link.
- Interactive targets are at least 44×44 CSS px (links inside running text are the exception).
- Never convey information by color alone, and never put text inside images (dates, names and titles are HTML text).
- Links to other sites open in a new tab, use `rel="noopener noreferrer"` and say so with sr-only text ("(opens in a new tab)").

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)
- Use the `inject()` function instead of constructor injection
