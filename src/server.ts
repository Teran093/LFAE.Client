import { AngularAppEngine, createRequestHandler } from '@angular/ssr';
import { CONTACT_ENDPOINT } from './app/shared/utils/contact';
import { ApiEnv, Background, handleApi } from './server/api-proxy';
import { ContactEnv, handleContact } from './server/contact';
import { SsrContext } from './server/ssr-api-backend';

const angularApp = new AngularAppEngine();

/** Renders a page. Static files are served by Cloudflare before this runs. */
async function render(request: Request, context?: SsrContext): Promise<Response> {
  const response = await angularApp.handle(request, context);
  return response ?? new Response('Not found', { status: 404 });
}

/** What `ng serve` uses instead of the Worker below. */
export const reqHandler = createRequestHandler((request) => render(request));

export default {
  // Our own endpoints run before Angular; `env` holds the Worker's settings and secrets
  async fetch(
    request: Request,
    env: ContactEnv & ApiEnv,
    background: Background,
  ): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === CONTACT_ENDPOINT) {
      return handleContact(request, env);
    }
    if (pathname.startsWith('/api/')) {
      return handleApi(request, env, background);
    }
    return render(request, { api: (apiRequest) => handleApi(apiRequest, env, background) });
  },
};
