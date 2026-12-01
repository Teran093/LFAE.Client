/** Development build settings (replaces environment.ts through angular.json). */
export const environment = {
  // Empty: relative `/api/...` URLs go through the dev server proxy (proxy.conf.json)
  apiBaseUrl: '' as string | null,
  // Cloudflare's public test key: the check always passes (pair it with the test secret)
  turnstileSiteKey: '1x00000000000000000000AA' as string | null,
};
