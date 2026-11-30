import {
  buildContactEmail,
  CONTACT_ERROR_CODES,
  parseContact,
  validateContact,
} from '../app/shared/utils/contact';

/**
 * Worker secrets and variables for the contact form (set in Cloudflare, see MIGRATION.md).
 * Without them the endpoint answers "unavailable" and the page points people to the email.
 */
export interface ContactEnv {
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  /** Who receives the messages, e.g. staff@lifeforall-europe.org. */
  CONTACT_TO?: string;
  /** Sender verified in Resend, e.g. "Life for All Europe <site@lifeforall-europe.org>". */
  CONTACT_FROM?: string;
}

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const RESEND = 'https://api.resend.com/emails';
const MAX_BODY = 32_000;

/** Answers in the ProblemDetail shape that errorInterceptor reads (`code`, `detail`). */
function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/**
 * Reads the body up to MAX_BODY bytes. Content-Length alone isn't enough: a chunked request has
 * none, and the header can lie. Stops reading as soon as the limit is passed.
 */
async function readBody(request: Request): Promise<Uint8Array<ArrayBuffer> | 'tooLarge'> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (request.body) {
    const reader = request.body.getReader();
    for (let read = await reader.read(); !read.done; read = await reader.read()) {
      size += read.value.byteLength;
      if (size > MAX_BODY) {
        await reader.cancel();
        return 'tooLarge';
      }
      chunks.push(read.value);
    }
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

async function isHuman(token: string, secret: string, ip: string | null): Promise<boolean> {
  if (!token) {
    return false;
  }
  const body = new FormData();
  body.set('secret', secret);
  body.set('response', token);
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
  // Only our own pages may post here
  if (request.headers.get('Origin') !== new URL(request.url).origin) {
    return reply(403, { code: 'FORBIDDEN', detail: 'Cross-site request' });
  }
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY) {
    return reply(413, { code: 'BAD_REQUEST', detail: 'Message too large' });
  }

  const body = await readBody(request);
  if (body === 'tooLarge') {
    return reply(413, { code: 'BAD_REQUEST', detail: 'Message too large' });
  }
  let form: FormData;
  try {
    // Rebuilt with the original Content-Type, which carries the multipart boundary
    form = await new Response(body, {
      headers: { 'Content-Type': request.headers.get('Content-Type') ?? '' },
    }).formData();
  } catch {
    return reply(400, { code: 'BAD_REQUEST', detail: 'Unreadable form' });
  }
  const input = parseContact(form);

  // Bots fill the hidden field: pretend it worked and send nothing
  if (input.website) {
    return reply(200, { ok: true });
  }

  const errors = validateContact(input);
  if (Object.keys(errors).length) {
    return reply(422, { code: 'VALIDATION_ERROR', detail: 'Invalid fields', fieldErrors: errors });
  }

  if (!env.TURNSTILE_SECRET_KEY || !env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM) {
    return reply(503, { code: CONTACT_ERROR_CODES.unavailable, detail: 'Not configured' });
  }

  const human = await isHuman(
    input.token,
    env.TURNSTILE_SECRET_KEY,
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
        reply_to: input.email,
        subject,
        text,
      }),
    });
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
