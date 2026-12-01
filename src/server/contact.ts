/*
 * The contact form's endpoint. It runs in the Cloudflare Worker (src/server.ts sends it every
 * request to /forms/contact before Angular sees it), so it never reaches the browser bundle.
 *
 * Flow: method → origin → size → read the form → honeypot → validate → secrets → Turnstile →
 * Resend. Each step answers with an error as soon as it fails, so the costly calls to Cloudflare
 * and Resend only happen for real, valid messages.
 */
import {
  buildContactEmail,
  CONTACT_ERROR_CODES,
  parseContact,
  validateContact,
} from '../app/shared/utils/contact';

/**
 * Worker secrets and variables for the contact form (set in Cloudflare, see wrangler.jsonc).
 * Without them the endpoint answers "unavailable" and the page points people to the email.
 */
export interface ContactEnv {
  /** Server half of Turnstile: proves to Cloudflare that the token is checked by us. */
  TURNSTILE_SECRET_KEY?: string;
  /** Lets the Worker send emails through Resend's API. */
  RESEND_API_KEY?: string;
  /** Who receives the messages, e.g. staff@lifeforall-europe.org. */
  CONTACT_TO?: string;
  /** Sender verified in Resend, e.g. "Life for All Europe <site@lifeforall-europe.org>". */
  CONTACT_FROM?: string;
}

/** Cloudflare's API that says whether a Turnstile token came from a person. */
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
/** Resend's API that sends an email. */
const RESEND = 'https://api.resend.com/emails';
/** 32 KB: plenty for the longest valid message (4000 characters), so bigger bodies are abuse. */
const MAX_BODY = 32_000;

/**
 * Builds a JSON response in the ProblemDetail shape that errorInterceptor reads (`code`,
 * `detail`, `fieldErrors`), so the page gets an AppError it can show.
 */
function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      // Answers depend on each message: no browser or Cloudflare cache may keep them
      'Cache-Control': 'no-store',
      // The browser must treat the answer as JSON, never guess another type
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/**
 * Reads the body up to MAX_BODY bytes. Content-Length alone isn't enough: a chunked request has
 * none, and the header can lie. The body arrives as a stream of chunks, so it is read one chunk
 * at a time and reading stops as soon as the limit is passed, without loading the rest.
 */
async function readBody(request: Request): Promise<Uint8Array<ArrayBuffer> | 'tooLarge'> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (request.body) {
    const reader = request.body.getReader();
    // read() resolves with { done, value }: one chunk of bytes, or done = true at the end
    for (let read = await reader.read(); !read.done; read = await reader.read()) {
      size += read.value.byteLength;
      if (size > MAX_BODY) {
        // Tells the sender we stop listening, so the rest isn't downloaded
        await reader.cancel();
        return 'tooLarge';
      }
      chunks.push(read.value);
    }
  }
  // Joins the chunks into one block of bytes, each one after the previous
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

/**
 * Asks Cloudflare whether the Turnstile token (made by the widget in the visitor's browser) is
 * valid. A token can be used only once and expires after 5 minutes. Any failure counts as "not
 * human", so the form never sends when Cloudflare can't be reached.
 */
async function isHuman(token: string, secret: string, ip: string | null): Promise<boolean> {
  if (!token) {
    return false;
  }
  const body = new FormData();
  body.set('secret', secret);
  body.set('response', token);
  // Optional: helps Cloudflare check that the token comes from the same visitor
  if (ip) {
    body.set('remoteip', ip);
  }
  try {
    const response = await fetch(SITEVERIFY, { method: 'POST', body });
    const data = (await response.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

/**
 * POST /forms/contact: checks the origin and size, the honeypot, the fields and Turnstile, then
 * emails the team through Resend with the visitor as reply-to. Personal data is never logged.
 */
export async function handleContact(request: Request, env: ContactEnv): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  }
  // Only our own pages may post here: browsers always send Origin on a POST, and another site
  // can't fake it
  if (request.headers.get('Origin') !== new URL(request.url).origin) {
    return reply(403, { code: 'FORBIDDEN', detail: 'Cross-site request' });
  }
  // Quick reject when the sender already says it's too big; readBody checks the real size
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY) {
    return reply(413, { code: 'BAD_REQUEST', detail: 'Message too large' });
  }

  const body = await readBody(request);
  if (body === 'tooLarge') {
    return reply(413, { code: 'BAD_REQUEST', detail: 'Message too large' });
  }
  let form: FormData;
  try {
    // A Response wrapped around the bytes lets us reuse the platform's multipart parser. It
    // needs the original Content-Type, which carries the boundary that separates the fields
    form = await new Response(body, {
      headers: { 'Content-Type': request.headers.get('Content-Type') ?? '' },
    }).formData();
  } catch {
    return reply(400, { code: 'BAD_REQUEST', detail: 'Unreadable form' });
  }
  const input = parseContact(form);

  // Bots fill the hidden field: pretend it worked (so they don't retry) and send nothing
  if (input.website) {
    return reply(200, { ok: true });
  }

  // Same rules as the page (shared/utils/contact.ts): the browser's checks can be skipped
  const errors = validateContact(input);
  if (Object.keys(errors).length) {
    return reply(422, { code: 'VALIDATION_ERROR', detail: 'Invalid fields', fieldErrors: errors });
  }

  // Missing secrets: the page then shows the email address instead of failing silently
  if (!env.TURNSTILE_SECRET_KEY || !env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM) {
    return reply(503, { code: CONTACT_ERROR_CODES.unavailable, detail: 'Not configured' });
  }

  const human = await isHuman(
    input.token,
    env.TURNSTILE_SECRET_KEY,
    // Cloudflare adds the visitor's real IP to every request that reaches the Worker
    request.headers.get('CF-Connecting-IP'),
  );
  if (!human) {
    return reply(403, { code: CONTACT_ERROR_CODES.captcha, detail: 'Captcha failed' });
  }

  const { subject, text } = buildContactEmail(input);
  try {
    const response = await fetch(RESEND, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM,
        to: [env.CONTACT_TO],
        // "Reply" in the team's mailbox answers the visitor, not the site's address
        reply_to: input.email,
        subject,
        text,
      }),
    });
    // fetch only throws when the network fails; an error answer (4xx/5xx) must be checked here
    if (!response.ok) {
      console.error(`contact: Resend answered ${response.status}`);
      return reply(502, { code: CONTACT_ERROR_CODES.sendFailed, detail: 'Email not sent' });
    }
  } catch {
    console.error('contact: Resend unreachable');
    return reply(502, { code: CONTACT_ERROR_CODES.sendFailed, detail: 'Email not sent' });
  }
  return reply(200, { ok: true });
}
