import { AngularAppEngine, createRequestHandler } from '@angular/ssr';

const angularApp = new AngularAppEngine();

/** Renders the Angular app. Static files are served by Cloudflare before this runs. */
export const reqHandler = createRequestHandler(async (request) => {
  const response = await angularApp.handle(request);
  return response ?? new Response('Not found', { status: 404 });
});

export default { fetch: reqHandler };
