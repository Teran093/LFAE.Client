/** Production build settings. `ng build` uses this file unless a configuration replaces it. */
export const environment = {
  // Empty: relative `/api/...` URLs, which the Worker sends to the API (src/server/api-proxy.ts).
  // null would switch the API off: services skip their calls
  apiBaseUrl: '' as string | null,
  // Cloudflare Turnstile site key of the contact form. Public by design; the secret key is a
  // Worker secret (see wrangler.jsonc). null = the form can't send.
  turnstileSiteKey: '0x4AAAAAAGX0BQf9W3FHxRjm' as string | null,
};
