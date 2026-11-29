/** Development build settings (replaces environment.ts through angular.json). */
export const environment = {
  // Empty: relative `/api/...` URLs go through the dev server proxy (proxy.conf.json)
  apiBaseUrl: '' as string | null,
};
