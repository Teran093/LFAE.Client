/*
 * Keep in step with the API's activity log: a feature that logs a new action, target type or
 * refusal reason adds its wording here (see "Activity log" in CLAUDE.md).
 */
import { ActivityEntry, ActivityFilters, LoginRejectionReason } from '../core/models/activity';

/**
 * One line of the Activity page as a sentence in parts, so the template can bold the names:
 * "<actor> <before> <target><after>", e.g. "Isaac" "changed" "Ana" "'s role".
 */
export interface ActivitySentence {
  /** Who did it; null for a refused sign-in, which has nobody signed in. */
  actor: string | null;
  before: string;
  target: string | null;
  after: string;
}

/** What each kind of target is called in a sentence ("edited the language Português"). */
// TODO: i18n
const TARGET_NOUNS: Record<string, string> = {
  user: '',
  language: 'the language ',
  country: 'the country ',
  church: 'the church ',
  event: 'the event ',
  meeting_type: 'the meeting type ',
};

/** Names languages in English, the dashboard's language. fallback "none": undefined if unknown. */
const LANGUAGE_NAMES = new Intl.DisplayNames('en', { type: 'language', fallback: 'none' });

/**
 * The target's name as stored with the line, except for languages: theirs was stored in the default
 * language of that moment ("Anglais"), so the same one would show under several names.
 */
function targetName(entry: ActivityEntry): string {
  if (entry.targetType === 'language' && entry.targetId) {
    return LANGUAGE_NAMES.of(entry.targetId) ?? entry.targetName ?? entry.targetId;
  }
  return entry.targetName ?? 'someone';
}

/** The noun before the target's name, unless the name already says it ("Church in Madrid"). */
function targetNoun(entry: ActivityEntry, target: string): string {
  if (entry.targetType === 'church' && /\bchurch\b/i.test(target)) {
    return '';
  }
  return TARGET_NOUNS[entry.targetType ?? ''] ?? '';
}

/** The line's sentence. */
// TODO: i18n
export function describeActivity(entry: ActivityEntry): ActivitySentence {
  const actor = entry.userDisplayName ?? 'The system';
  const target = targetName(entry);
  const isLanguage = entry.targetType === 'language';
  const noun = targetNoun(entry, target);
  const sentence = (before: string, after = ''): ActivitySentence => ({
    actor,
    before: `${before} ${noun}`.trimEnd(),
    target,
    after,
  });

  switch (entry.action) {
    case 'login':
      return { actor, before: 'signed in', target: null, after: '' };
    case 'logout':
      return { actor, before: 'signed out', target: null, after: '' };
    case 'login_rejected':
      return {
        actor: null,
        before: 'Refused sign-in for',
        target: entry.attemptedEmail,
        after: '',
      };
    case 'create':
      return sentence('added');
    case 'update':
      return sentence('edited');
    case 'delete':
      // A church or an event only moves to the trash; deleting it for good is 'purge'
      return entry.targetType === 'church' || entry.targetType === 'event'
        ? sentence('moved', ' to the trash')
        : sentence('deleted');
    case 'restore':
      return sentence('restored');
    case 'purge':
      return sentence('permanently deleted');
    case 'publish':
      return sentence('published');
    case 'unpublish':
      return sentence('took', ' off the website');
    case 'role_change':
      return sentence('changed', "'s role");
    case 'deactivate':
      return sentence(isLanguage ? 'turned off' : 'deactivated');
    case 'activate':
      return sentence(isLanguage ? 'turned on' : 'reactivated');
    case 'sessions_revoke':
      return sentence('signed', ' out everywhere');
    case 'google_unlink':
      return sentence('unlinked', "'s Google account");
    case 'default_change':
      // Only languages have a default, and the sentence already says so: no noun
      return { actor, before: 'made', target, after: ' the default language' };
  }
}

/** Why a sign-in was refused, under the line. Only owners see it. */
// TODO: i18n
export const REJECTION_REASONS: Record<LoginRejectionReason, string> = {
  not_registered: "This email isn't a dashboard user.",
  deactivated: 'This user is deactivated.',
  email_unverified: "Google hasn't verified this email address.",
  account_mismatch: 'A different Google account is linked to this user.',
};

/** What the Activity page's chips filter by. */
export type ActivityKind =
  'all' | 'rejected' | 'user' | 'language' | 'country' | 'event' | 'church' | 'meeting_type';

/** The chips, in order, and the API filter each one stands for. */
// TODO: i18n
export const ACTIVITY_KINDS: { value: ActivityKind; label: string; filter: ActivityFilters }[] = [
  { value: 'all', label: 'Everything', filter: {} },
  { value: 'rejected', label: 'Refused sign-ins', filter: { action: 'login_rejected' } },
  { value: 'user', label: 'Users', filter: { targetType: 'user' } },
  { value: 'language', label: 'Languages', filter: { targetType: 'language' } },
  { value: 'country', label: 'Countries', filter: { targetType: 'country' } },
  { value: 'event', label: 'Events', filter: { targetType: 'event' } },
  { value: 'church', label: 'Churches', filter: { targetType: 'church' } },
  { value: 'meeting_type', label: 'Meeting types', filter: { targetType: 'meeting_type' } },
];
