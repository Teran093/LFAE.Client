import { AngularAppEngine, createRequestHandler } from '@angular/ssr';
import { CONTACT_ENDPOINT } from './app/shared/utils/contact';
import { TICKETS_ENDPOINT } from './app/shared/utils/tickets';
import { ContactEnv, handleContact } from './server/contact';
import { handleTickets, TicketsEnv } from './server/tickets';

const angularApp = new AngularAppEngine();

/** Renders the Angular app. Static files are served by Cloudflare before this runs. */
export const reqHandler = createRequestHandler(async (request) => {
  const response = await angularApp.handle(request);
  return response ?? new Response('Not found', { status: 404 });
});

export default {
  // Worker endpoints run before Angular; `env` holds their secrets and bindings
  async fetch(request: Request, env: ContactEnv & TicketsEnv): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === CONTACT_ENDPOINT) {
      return handleContact(request, env);
    }
    if (path === TICKETS_ENDPOINT) {
      return handleTickets(request, env);
    }
    return (await reqHandler(request)) ?? new Response('Not found', { status: 404 });
  },
};
