/** Production build settings. `ng build` uses this file unless a configuration replaces it. */
export const environment = {
  // null = no backend is deployed yet, so services skip their API calls.
  // Once it exists, set its origin here (e.g. 'https://api.example.org') to switch them on.
  apiBaseUrl: null as string | null,
};
