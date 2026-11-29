import { AngularAppEngine, createRequestHandler } from '@angular/ssr';
import { CONTACT_ENDPOINT } from './app/shared/utils/contact';
import { ContactEnv, handleContact } from './server/contact';

const angularApp = new AngularAppEngine();

/** Renders the Angular app. Static files are served by Cloudflare before this runs. */
export const reqHandler = createRequestHandler(async (request) => {
  const response = await angularApp.handle(request);
  return response ?? new Response('Not found', { status: 404 });
});

export default {
  // The contact form's endpoint runs before Angular; `env` holds its Worker secrets
  async fetch(request: Request, env: ContactEnv): Promise<Response> {
    if (new URL(request.url).pathname === CONTACT_ENDPOINT) {
      return handleContact(request, env);
    }
    return (await reqHandler(request)) ?? new Response('Not found', { status: 404 });
  },
};
