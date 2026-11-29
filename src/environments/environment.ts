/** Production build settings. `ng build` uses this file unless a configuration replaces it. */
export const environment = {
  // null = no backend is deployed yet, so services skip their API calls.
  // Once it exists, set its origin here (e.g. 'https://api.example.org') to switch them on.
  apiBaseUrl: null as string | null,
  // Cloudflare Turnstile site key of the contact form. Public by design; the secret key is a
  // Worker secret (MIGRATION.md, Contact). null = the form can't send.
  turnstileSiteKey: '0x4AAAAAAGX0BQf9W3FHxRjm' as string | null,
};
