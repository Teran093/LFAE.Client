# Pending before launch

Open tasks for João, left over from the site migration (Nov 2026). Tick each one when it's done,
and delete this file when the list is empty.

## Contact form

- [ ] **Worker secrets.** In Cloudflare → Workers → `lfae-client` → Settings → Variables and
      Secrets, add four values of type _Secret_:
  - `TURNSTILE_SECRET_KEY`: the secret key of the site's Turnstile widget.
  - `RESEND_API_KEY`: an API key from Resend.
  - `CONTACT_TO`: who receives the messages (staff@lifeforall-europe.org).
  - `CONTACT_FROM`: the sender, e.g. `Life for All Europe <site@lifeforall-europe.org>`.

  Until they exist, the form can't send and asks people to write to the email instead.

- [ ] **Resend domain.** Verify `lifeforall-europe.org` in Resend (the sender's domain must be
      verified), then send one real test message from the deployed site.

## CEAPE page

- [ ] **Video and photos.** The page has no presentation video and no photos of the facilities.
      Send a YouTube link (or the old MP4 files) and photos. Some of the old CEAPE photos show
      minors: only use photos the ministry has consent for.

## Privacy policy and terms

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

## Resources page

- [ ] **Drive permissions.** Check that every Google Drive folder linked from `/resources` and
      `/photo-gallery` is shared as "Anyone with the link can view", and that nothing private is
      inside them.
