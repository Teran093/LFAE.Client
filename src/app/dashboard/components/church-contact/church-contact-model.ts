import {
  applyWhen,
  email,
  maxLength,
  pattern,
  required,
  SchemaPathTree,
  validate,
} from '@angular/forms/signals';
import { ChurchContact, ChurchContactRequest } from '../../../core/models/dashboard-church';
import { todayIso } from '../../../shared/utils/dates';
import { notBlank } from '../../../shared/utils/form-validators';

/** The contact as the form edits it: a text box holds "", never null. */
export interface ChurchContactModel {
  /** False when the church has no contact, or it will be removed on saving. */
  exists: boolean;
  name: string;
  email: string;
  phone: string;
  /** The answer to "is this another person?", asked when only the name changes. */
  anotherPerson: '' | 'yes' | 'no';
  /** The new consent: "2026-12-20", and how it was given. */
  givenAt: string;
  note: string;
}

/** What the section starts with: the saved contact, or none. */
export function toContactModel(saved: ChurchContact | null): ChurchContactModel {
  return {
    exists: saved !== null,
    name: saved?.name ?? '',
    email: saved?.email ?? '',
    phone: saved?.phone ?? '',
    anotherPerson: '',
    givenAt: '',
    note: '',
  };
}

/** What the API receives: null deletes the contact and withdraws its consent. */
export function toContactRequest(
  contact: ChurchContactModel,
  saved: ChurchContact | null,
): ChurchContactRequest | null {
  if (!contact.exists) {
    return null;
  }
  return {
    name: contact.name.trim(),
    email: cleanEmail(contact.email) || null,
    phone: contact.phone.trim() || null,
    // null keeps the current consent
    newConsent: needsConsent(contact, saved)
      ? { givenAt: contact.givenAt, note: contact.note.trim() }
      : null,
  };
}

/**
 * Whether only the name changed. It may be a corrected typo or another person with the same email,
 * and only the one who types it knows.
 */
export function asksWhoItIs(contact: ChurchContactModel, saved: ChurchContact | null): boolean {
  const name = contact.name.trim();
  return saved !== null && name !== '' && name !== saved.name && !hasNewDetails(contact, saved);
}

/** Whether the person has to agree (again) to be published: the rules of LFAE.Api. */
export function needsConsent(contact: ChurchContactModel, saved: ChurchContact | null): boolean {
  return (
    saved === null ||
    hasNewDetails(contact, saved) ||
    (asksWhoItIs(contact, saved) && contact.anotherPerson === 'yes')
  );
}

/** The contact's rules, inside the church form's. */
// TODO: i18n (messages). The limits are those in LFAE.Api's ChurchContactRequest
export function contactRules(
  path: SchemaPathTree<ChurchContactModel>,
  saved: () => ChurchContact | null,
): void {
  applyWhen(
    path,
    ({ value }) => value().exists,
    (contact) => {
      required(contact.name, { message: 'Enter their name.' });
      notBlank(contact.name, 'Enter their name.');
      maxLength(contact.name, 100, { message: 'Use 100 characters or fewer.' });

      validate(contact.email, ({ value, valueOf }) =>
        value().trim() || valueOf(contact.phone).trim()
          ? undefined
          : { kind: 'unreachable', message: 'Enter an email address or a phone number.' },
      );
      email(contact.email, { message: 'Enter an email address like name@example.com.' });
      maxLength(contact.email, 254, { message: 'Use 254 characters or fewer.' });
      pattern(contact.phone, /^\s*\+?[0-9(][0-9 ().-]{5,}\s*$/, {
        message: 'Enter a phone number, with + and the country code first.',
      });
      maxLength(contact.phone, 30, { message: 'Use 30 characters or fewer.' });
    },
  );
  applyWhen(
    path,
    ({ value }) => value().exists && asksWhoItIs(value(), saved()),
    (contact) => required(contact.anotherPerson, { message: 'Choose one of the two.' }),
  );
  applyWhen(
    path,
    ({ value }) => value().exists && needsConsent(value(), saved()),
    (contact) => {
      required(contact.givenAt, { message: 'Enter the day they agreed.' });
      validate(contact.givenAt, ({ value }) =>
        value() > todayIso()
          ? { kind: 'future', message: "The day can't be in the future." }
          : undefined,
      );
      required(contact.note, { message: 'Say how they agreed.' });
      notBlank(contact.note, 'Say how they agreed.');
      maxLength(contact.note, 500, { message: 'Use 500 characters or fewer.' });
    },
  );
}

/** Whether an email or phone was added or changed. Removing one publishes less, so it isn't. */
function hasNewDetails(contact: ChurchContactModel, saved: ChurchContact): boolean {
  const newEmail = cleanEmail(contact.email);
  const newPhone = digitsOf(contact.phone);
  return (
    (newEmail !== '' && newEmail !== saved.email) ||
    (newPhone !== '' && newPhone !== digitsOf(saved.phone ?? ''))
  );
}

/** As the API stores it, so "Ana@…" isn't a change. */
function cleanEmail(text: string): string {
  return text.trim().toLowerCase();
}

/** "+351 912 345 678" and "+351912345678" are the same number. */
function digitsOf(phone: string): string {
  return phone.replace(/[^0-9+]/g, '');
}
