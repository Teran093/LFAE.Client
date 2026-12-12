import { ActivityAction, ActivityEntry } from '../core/models/activity';
import { describeActivity } from './activity-labels';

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

  it('names the kind of target when it is not a user', () => {
    expect(read(line('update', { targetType: 'language', targetName: 'Português' }))).toBe(
      'Isaac edited the language Português',
    );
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
