/*
 * Contact form rules shared by the page (browser) and the Worker endpoint (src/server/contact.ts),
 * so both validate the same way. Pure functions, no I/O. Adapted from the colleague's project.
 */

/** Handled by the Worker in src/server.ts, not by Angular. Outside /api, which is the backend's. */
export const CONTACT_ENDPOINT = '/forms/contact';

export const CONTACT_LIMITS = { name: 120, email: 200, message: 4000 } as const;

/** Reply languages the form offers (the site's languages). */
export const CONTACT_LANGUAGES = ['en', 'pt', 'es', 'fr', 'de', 'it'] as const;

/** Codes the endpoint answers with, in the `code` field (read by errorInterceptor). */
export const CONTACT_ERROR_CODES = {
  /** The Worker has no keys yet (Turnstile, Resend). */
  unavailable: 'CONTACT_UNAVAILABLE',
  captcha: 'CONTACT_CAPTCHA',
  sendFailed: 'CONTACT_SEND_FAILED',
} as const;

export type ContactField = 'name' | 'email' | 'message' | 'consent';
export type ContactErrorCode = 'required' | 'email' | 'consent' | 'tooLong';
export type ContactErrors = Partial<Record<ContactField, ContactErrorCode>>;

/** The fields of a contact message, as the page sends them and the Worker reads them. */
export interface ContactInput {
  name: string;
  email: string;
  message: string;
  consent: boolean;
  /** Preferred reply language (a code from CONTACT_LANGUAGES). */
  language: string;
  /** Church slug, or '' for "I don't know yet". */
  church: string;
  /** Honeypot: hidden from people, filled in only by bots. */
  website: string;
  /** Turnstile response token. */
  token: string;
}

/** Same rule as `<input type="email">` in practice: something@something.tld, no spaces. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID = /^[a-z0-9-]{1,60}$/;

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
}

/** Reads the posted fields (names match the form on the Contact page). */
export function parseContact(form: FormData): ContactInput {
  return {
    name: text(form, 'name').trim(),
    email: text(form, 'email').trim(),
    message: text(form, 'message').trim(),
    consent: form.get('consent') === 'true',
    language: text(form, 'language'),
    church: text(form, 'church'),
    website: text(form, 'website'),
    token: text(form, 'cf-turnstile-response'),
  };
}

/** Errors per field; an empty object means the input is valid. */
export function validateContact(input: ContactInput): ContactErrors {
  const errors: ContactErrors = {};
  if (!input.name) {
    errors.name = 'required';
  } else if (input.name.length > CONTACT_LIMITS.name) {
    errors.name = 'tooLong';
  }
  if (!input.email) {
    errors.email = 'required';
  } else if (input.email.length > CONTACT_LIMITS.email || !EMAIL.test(input.email)) {
    errors.email = 'email';
  }
  if (!input.message) {
    errors.message = 'required';
  } else if (input.message.length > CONTACT_LIMITS.message) {
    errors.message = 'tooLong';
  }
  if (!input.consent) {
    errors.consent = 'consent';
  }
  return errors;
}

/** Line breaks in a header would let someone inject extra email headers. */
function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

// TODO: i18n (decide which language the team's email uses: the page's language or a fixed one)
/**
 * The plain-text email sent to the team. Unknown language or church values are dropped rather
 * than echoed.
 */
export function buildContactEmail(input: ContactInput): { subject: string; text: string } {
  const language = (CONTACT_LANGUAGES as readonly string[]).includes(input.language)
    ? input.language
    : '';
  const church = ID.test(input.church) ? input.church : '';
  const subject = `[Site] Message from ${oneLine(input.name)}${church ? ` (${church})` : ''}`;
  const lines = [
    `Name: ${oneLine(input.name)}`,
    `Email: ${oneLine(input.email)}`,
    `Reply language: ${language || '—'}`,
    `Nearest church: ${church || "doesn't know yet"}`,
    '',
    input.message,
    '',
    '—',
    'Sent from the contact form on the website. Reply directly to this email.',
  ];
  return { subject: subject.slice(0, 200), text: lines.join('\n') };
}
