/*
 * Sends /api/** to LFAE.Api (Spring Boot on Cloud Run). It runs in the Cloudflare Worker, so for the
 * browser the API is on the site's own address: no CORS, and the session cookie just works.
 *
 * It also keeps the public answers in Workers KV, so visitors almost never wake up the API or its
 * database, which stop when nobody uses them.
 */

/** The part of a KV namespace used here. */
interface KvStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl: number }): Promise<void>;
}

/** Worker settings for the API (see wrangler.jsonc). */
export interface ApiEnv {
  /** Cloud Run's address, e.g. https://lfae-api-123.europe-west1.run.app */
  API_ORIGIN?: string;
  /** Secret: proves to the API that the request comes from the Worker (its WorkerSecretFilter). */
  API_WORKER_SECRET?: string;
  /** Public answers. Without it, every request goes to the API. */
  API_CACHE?: KvStore;
}

/** Lets work finish after the answer is sent (Cloudflare's ExecutionContext). */
export interface Background {
  waitUntil(work: Promise<unknown>): void;
}

/** Public answers, the same for every visitor: the lists of churches and events, and each one's page. */
const CACHEABLE = /^\/api\/(churches|events)(\/[^/]{1,200})?$/;
/** Writes that change nothing the public site shows. Any other one empties the cache. */
const PRIVATE_WRITES = /^\/api\/(logout|me|oauth2|login|dashboard\/users)(\/|$)/;
/** Signing in with Google: the way there, and the way back. */
const SIGN_IN = /^\/api\/(oauth2|login\/oauth2)\//;
/** A safety net: a change made directly in the database shows up within a day. */
const KEEP_FOR = 24 * 60 * 60;
/** Holds the name of the current "generation" of answers (see `forgetAnswers`). */
const GENERATION = 'generation';
/** KV takes one write per second to the same key; a bit more, to be safe. */
const RETRY_AFTER = 1100;
/** Headers a visitor could forge to pass for the Worker or for another address. */
const PROXY_HEADERS = /^(forwarded|x-forwarded-.*|x-lfae-worker-secret)$/i;

/** An error in the ProblemDetail shape that errorInterceptor reads. */
function problem(status: number, code: string, detail: string): Response {
  return Response.json(
    { status, code, detail },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

/**
 * Answers a request to /api/**. When the API is down, people signing in go back to the sign-in page,
 * which says so: the browser opens these addresses itself, and would show them the error as JSON.
 */
export async function handleApi(
  request: Request,
  env: ApiEnv,
  background: Background,
): Promise<Response> {
  const response = await answer(request, env, background);
  const { origin, pathname } = new URL(request.url);
  if (response.status < 500 || request.method !== 'GET' || !SIGN_IN.test(pathname)) {
    return response;
  }
  return new Response(null, {
    status: 302,
    headers: {
      Location: `${origin}/dashboard/login?error=unavailable`,
      'Cache-Control': 'no-store',
    },
  });
}

/** From the cache if it can, otherwise from the API. */
async function answer(request: Request, env: ApiEnv, background: Background): Promise<Response> {
  const { pathname } = new URL(request.url);
  // Only for the weekly GitHub Action, which calls Cloud Run directly
  if (isInternal(pathname)) {
    return problem(404, 'NOT_FOUND', 'Not found');
  }
  if (!env.API_ORIGIN || !env.API_WORKER_SECRET) {
    return problem(503, 'BACKEND_UNAVAILABLE', 'The API is not configured');
  }

  const cache = env.API_CACHE;
  if (request.method === 'GET') {
    return cache && isCacheable(request)
      ? readThroughCache(request, env, cache, background)
      : forward(request, env);
  }

  const response = await forward(request, env);
  // After a 5xx or a lost answer, the change may have been saved: forget the answers too
  const maybeSaved = response.ok || response.status >= 500;
  if (cache && maybeSaved && !PRIVATE_WRITES.test(pathname)) {
    background.waitUntil(forgetAnswers(cache));
  }
  return response;
}

/** True for /api/internal/**, also when it is written with escapes (/api/%69nternal). */
function isInternal(pathname: string): boolean {
  try {
    return /^\/api\/internal(\/|$)/i.test(decodeURIComponent(pathname));
  } catch {
    // Broken escapes: the API refuses them
    return false;
  }
}

/** People signed in to the dashboard always get the latest answer, never a kept one. */
function isCacheable(request: Request): boolean {
  const { pathname, search } = new URL(request.url);
  const isSignedIn = /(^|;\s*)SESSION=/.test(request.headers.get('Cookie') ?? '');
  // TODO: accept ?lang= once the public site has more than one language
  return CACHEABLE.test(pathname) && search === '' && !isSignedIn;
}

/** Sends the request to the API as the Worker, and hands back its answer untouched. */
async function forward(request: Request, env: ApiEnv): Promise<Response> {
  const url = new URL(request.url);
  const headers = new Headers(request.headers);
  for (const name of [...headers.keys()]) {
    if (PROXY_HEADERS.test(name)) {
      headers.delete(name);
    }
  }
  headers.set('X-LFAE-Worker-Secret', env.API_WORKER_SECRET ?? '');
  // The API builds Google's return address from these
  headers.set('X-Forwarded-Host', url.host);
  headers.set('X-Forwarded-Proto', url.protocol.replace(':', ''));

  const target = new URL(url.pathname + url.search, env.API_ORIGIN);
  const init: RequestInit & { duplex: 'half' } = {
    method: request.method,
    headers,
    body: request.body,
    // Needed to pass a body on while it is still arriving (e.g. a photo)
    duplex: 'half',
    // The browser must follow the redirects (to Google and back), not the Worker
    redirect: 'manual',
  };
  try {
    return await fetch(new Request(target, init));
  } catch {
    return problem(503, 'BACKEND_UNAVAILABLE', 'The API cannot be reached');
  }
}

/** The kept answer, or the API's, which is then kept for the next visitor. */
async function readThroughCache(
  request: Request,
  env: ApiEnv,
  cache: KvStore,
  background: Background,
): Promise<Response> {
  // KV may fail (e.g. past the free plan's daily limit): the API then answers, as if it were empty
  const generation = await cache.get(GENERATION).catch(() => null);
  const key = `${generation ?? 'first'}:${new URL(request.url).pathname}`;
  const kept = await cache.get(key).catch(() => null);
  if (kept !== null) {
    return publicAnswer(kept);
  }

  const response = await forward(request, env);
  if (response.status !== 200) {
    return response;
  }
  const body = await response.text();
  background.waitUntil(cache.put(key, body, { expirationTtl: KEEP_FOR }).catch(() => undefined));
  return publicAnswer(body);
}

/** Only the body is kept: the API's headers carry a cookie made for one visitor. */
function publicAnswer(body: string): Response {
  return new Response(body, {
    headers: {
      'Content-Type': 'application/json',
      // The browser asks again each time, so a change isn't hidden by its own cache
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/**
 * Forgets every kept answer by starting a new generation: its name is part of each key, so the old
 * answers are never read again and expire by themselves. Deleting them one by one would miss an
 * answer read before the change and saved after it.
 */
async function forgetAnswers(cache: KvStore): Promise<void> {
  const generation = crypto.randomUUID();
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      await cache.put(GENERATION, generation);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, RETRY_AFTER));
    }
  }
  console.error('The API cache could not be emptied: the site may show old content for a day');
}
