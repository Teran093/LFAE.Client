# Pending before launch

Open tasks left over from the site migration (Nov 2026), by person, and other work still
to do. Tick each one when it's done, and delete this file when the list is empty.

## João

### Contact form

- [ ] **Worker secrets.** In Cloudflare → Workers → `lfae-client` → Settings → Variables and
      Secrets, add four values of type _Secret_:
  - `TURNSTILE_SECRET_KEY`: the secret key of the site's Turnstile widget.
  - `RESEND_API_KEY`: an API key from Resend.
  - `CONTACT_TO`: who receives the messages (staff@lifeforall-europe.org).
  - `CONTACT_FROM`: the sender, e.g. `Life for All Europe <site@lifeforall-europe.org>`.

  Until they exist, the form can't send and asks people to write to the email instead.

- [ ] **Resend domain.** Verify `lifeforall-europe.org` in Resend (the sender's domain must be
      verified), then send one real test message from the deployed site.

### CEAPE page

- [ ] **Video and photos.** The page has no presentation video and no photos of the facilities.
      Send a YouTube link (or the old MP4 files) and photos. Some of the old CEAPE photos show
      minors: only use photos the ministry has consent for.

### Privacy policy and terms

- [ ] **Legal review of Privacy sections 8 (cookies) and 13 (third parties).** They use your
      adapted wording, trimmed to what the site really uses: no own, advertising or analytics
      cookies; Turnstile only when the contact form is used; hosted by Cloudflare; messages
      delivered through Resend; church maps stored on the site. Also: the Worker has Cloudflare
      logs switched on (`observability.logs` in `wrangler.jsonc`). Request logs can include IP
      addresses, so the policy may need to say so.
- [ ] **Errors copied from the old site**, kept word for word until someone decides:
  - Privacy sections 9 and 10 repeat the same paragraph.
  - Privacy section 12 mentions a _Data Access/Deletion Request Form_ that doesn't exist.
  - Terms section 2 mentions newsletters and Colportagem.

### Resources page

- [ ] **Drive permissions.** Check that every Google Drive folder linked from `/resources` and
      `/photo-gallery` is shared as "Anyone with the link can view", and that nothing private is
      inside them.

## Isaac

### Review the migrated pages

Checked for serious errors before the merge (AXE, console errors, sideways scroll, one `<h1>`,
keyboard). Still to do: look at each one in the browser, read its code and adjust it to taste.

- [ ] Home and its 8 sections
- [ ] Events and event detail
- [ ] Churches (with `churches-map`) and church detail. Their design was redone on 2026-12-28 (by
      country, photos, header with the meeting times, photo viewer): look at them again together with
      the events pages
- [ ] About and Beliefs
- [ ] CEAPE
- [ ] Programs
- [ ] Resources
- [ ] Offerings: the button of the "Card, Multibanco and more" card looks odd. Fix it in its own
      branch (seen while working on dev-dashboard-users).
- [ ] Contact us (with `contact-form`)
- [ ] Photo gallery
- [ ] 404

### Review the public layout

- [ ] `navbar`: `isGroupActive`, the language panel and the _Menu_ button (the menu buttons are
      reviewed).
- [ ] `mobile-menu`
- [ ] `footer`
- [ ] `public-layout`: `scrollToTop` (the skip link and the scroll area are reviewed).

## Design review

- [ ] **A full design review of the whole site with the `frontend-design` skill** (Isaac, 2026-12-24):
      every public page, the public layout and the dashboard, for visual direction, typography,
      layout and anything that reads as a generic template. The brand and product rules in
      [CLAUDE.md](CLAUDE.md) and [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) win over the skill's defaults.
      For the future: after the churches adaptation, and before launch. Findings go here as tasks,
      and each change keeps the "Before finishing UI work" checks (AXE, keyboard, 360/768/1280).

- [ ] **Redesign the scrollbar, in the dashboard and in the public site** (Isaac, 2026-12-25): today
      it is the browser's own. Use the standard `scrollbar-color` and `scrollbar-width` with the
      tokens of each area (the dashboard also in dark), and keep it wide enough to grab.

## Dark mode

Today the dashboard follows the system theme and the public site is light only. The plan, the
tokens and the measured contrast are in "Dark mode (plan)" in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

- [ ] **Manual theme switch (system, light, dark), in the dashboard and in the public site.** A
      visible control in both areas (e.g. in the dashboard sidebar and in the public navbar and
      mobile menu), with "system" as the default. The choice is saved in `localStorage` and
      applied as a `.light` or `.dark` class on `<html>` by a small inline script in `index.html`,
      before the first paint, so SSR pages don't flash. Change the `dark` variant in `token.css`
      as the plan shows.
- [ ] **Dark design for the public site, page by page**, before the switch is offered there: the
      navy and light bands, the veils over photos, the logos and `tertiary` (fails on dark
      backgrounds). Check each page with AXE in both modes.

## Dashboard

- [ ] **Make `app-select` work with the keyboard**, in its own branch: the arrows do nothing and Tab
      skips the options (WCAG 2.1.1). Copy how `app-combobox` does it (`aria-activedescendant`, a
      list that also opens inside a `<dialog>`), and let a `<label>` name it. Until then only the
      demo page uses it: use a native `<select class="dash-input">`.
- [ ] **A date field of our own (`app-date-field`)**, in a branch right before the events form: the browser's calendar can't be
      styled, so it doesn't match the theme (Isaac, 2026-12-28). It replaces the three
      `<input type="date">` (the church contact's consent, From and To on the Activity page) and
      serves the events form. The date can still be typed; the calendar opens with `appOverlay`,
      works with the keyboard, and has `min` and `max`.
- [ ] **A time field of our own (`app-time-field`)**, in the same branch, after the date one. It starts
      from `app-combobox`: typing "19" leaves 19:00 to 19:45, the list keeps every quarter of an
      hour, and any other time (19:10) can be typed. It replaces the `<select>` of the church's
      meetings and serves the events form.
- [ ] **Make the website's language picker follow the dashboard's languages** once the texts are
      translated: today `SiteLanguageService` has a fixed list (see its TODO).
- [ ] **Extract `dash-text-field` and `dash-radio-group` when building the events form.** The
      "Add user" dialog (`user-form-dialog`) writes its label, input, error and radio cards by
      hand. Once the events form needs the same pieces, move them to shared components.
