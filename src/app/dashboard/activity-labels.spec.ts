import { ActivityAction, ActivityEntry } from '../core/models/activity';
import { ACTIVITY_KINDS, describeActivity } from './activity-labels';

/** A line by Isaac on the user Ana, with this action. */
function line(action: ActivityAction, changes: Partial<ActivityEntry> = {}): ActivityEntry {
  return {
    id: 1,
    occurredAt: '2026-12-12T19:16:14Z',
    userId: '1',
    userDisplayName: 'Isaac',
    action,
    attemptedEmail: null,
    reason: null,
    targetType: 'user',
    targetId: '2',
    targetName: 'Ana',
    ...changes,
  };
}

/** The sentence as one plain string, the way it reads on the page. */
function read(entry: ActivityEntry): string {
  const { actor, before, target, after } = describeActivity(entry);
  return [actor, before, target ? target + after : null].filter(Boolean).join(' ');
}

describe('describeActivity', () => {
  it.each<[ActivityAction, string]>([
    ['create', 'Isaac added Ana'],
    ['update', 'Isaac edited Ana'],
    ['role_change', "Isaac changed Ana's role"],
    ['deactivate', 'Isaac deactivated Ana'],
    ['activate', 'Isaac reactivated Ana'],
    ['sessions_revoke', 'Isaac signed Ana out everywhere'],
    ['google_unlink', "Isaac unlinked Ana's Google account"],
  ])('%s on a user', (action, sentence) => {
    expect(read(line(action))).toBe(sentence);
  });

  it('names the kind of target when it is a country', () => {
    const entry = line('update', { targetType: 'country', targetId: 'BE', targetName: 'Belgium' });
    expect(read(entry)).toBe('Isaac edited the country Belgium');
  });

  it.each<[ActivityAction, string]>([
    ['create', 'Isaac added the church CODE – Torres Vedras'],
    ['update', 'Isaac edited the church CODE – Torres Vedras'],
    ['delete', 'Isaac moved the church CODE – Torres Vedras to the trash'],
    ['restore', 'Isaac restored the church CODE – Torres Vedras'],
    ['purge', 'Isaac permanently deleted the church CODE – Torres Vedras'],
  ])('%s on a church', (action, sentence) => {
    const church = { targetType: 'church', targetId: '3', targetName: 'CODE – Torres Vedras' };
    expect(read(line(action, church))).toBe(sentence);
  });

  it('leaves out "the church" when the name already says it', () => {
    const entry = line('update', { targetType: 'church', targetName: 'Church in Madrid' });
    expect(read(entry)).toBe('Isaac edited Church in Madrid');
  });

  it.each<[ActivityAction, string]>([
    ['create', 'Isaac added the event Youth day'],
    ['publish', 'Isaac published the event Youth day'],
    ['unpublish', 'Isaac took the event Youth day off the website'],
    ['delete', 'Isaac moved the event Youth day to the trash'],
  ])('%s on an event', (action, sentence) => {
    expect(read(line(action, { targetType: 'event', targetName: 'Youth day' }))).toBe(sentence);
  });

  it('names the kind of target when it is a meeting type', () => {
    const entry = line('delete', { targetType: 'meeting_type', targetName: 'Prayer' });
    expect(read(entry)).toBe('Isaac deleted the meeting type Prayer');
  });

  it.each<[ActivityAction, string]>([
    ['activate', 'Isaac turned on the language French'],
    ['deactivate', 'Isaac turned off the language French'],
    ['default_change', 'Isaac made French the default language'],
    // Lines from before the API told these changes apart
    ['update', 'Isaac edited the language French'],
  ])('%s on a language', (action, sentence) => {
    const language = { targetType: 'language', targetId: 'fr', targetName: 'French' };
    expect(read(line(action, language))).toBe(sentence);
  });

  it('always names a language in English, whatever the default was when it was logged', () => {
    const entry = line('activate', {
      targetType: 'language',
      targetId: 'en',
      targetName: 'Anglais',
    });
    expect(read(entry)).toBe('Isaac turned on the language English');
  });

  it('describes sign-ins without a target', () => {
    expect(read(line('login', { targetType: null, targetName: null }))).toBe('Isaac signed in');
  });

  it('shows the email of a refused sign-in, with nobody as the actor', () => {
    const entry = line('login_rejected', {
      userId: null,
      userDisplayName: null,
      attemptedEmail: 'someone@example.com',
      reason: 'not_registered',
      targetType: null,
      targetName: null,
    });
    expect(describeActivity(entry).actor).toBeNull();
    expect(read(entry)).toBe('Refused sign-in for someone@example.com');
  });

  it('calls a line without a user "The system"', () => {
    expect(read(line('delete', { userId: null, userDisplayName: null }))).toBe(
      'The system deleted Ana',
    );
  });
});

describe('ACTIVITY_KINDS', () => {
  it.each([
    ['Countries', 'country'],
    ['Events', 'event'],
    ['Churches', 'church'],
    ['Meeting types', 'meeting_type'],
  ])('lets owners filter by %s', (label, targetType) => {
    const chip = ACTIVITY_KINDS.find((kind) => kind.label === label);
    expect(chip?.filter).toEqual({ targetType });
  });
});
