/** What a line of the activity log records, in the API's lowercase. */
export type ActivityAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'restore'
  | 'purge'
  | 'publish'
  | 'unpublish'
  | 'login'
  | 'login_rejected'
  | 'logout'
  | 'role_change'
  | 'deactivate'
  | 'activate'
  | 'sessions_revoke'
  | 'google_unlink'
  | 'default_change';

/** Why a Google sign-in was refused. Only owners see it; the person is just told "no access". */
export type LoginRejectionReason =
  'not_registered' | 'deactivated' | 'email_unverified' | 'account_mismatch';

/** One line of the Activity page (`GET /api/dashboard/activity`). */
export interface ActivityEntry {
  id: number;
  /** ISO instant. */
  occurredAt: string;
  /** Who did it; null for the system and for refused sign-ins. */
  userId: string | null;
  /** Their name today, not when it happened. */
  userDisplayName: string | null;
  action: ActivityAction;
  /** Only on login_rejected: the email that tried to sign in. */
  attemptedEmail: string | null;
  /** Only on login_rejected. */
  reason: LoginRejectionReason | null;
  /** What it was done to ('user', 'language'…); null for sign-ins and sign-outs. */
  targetType: string | null;
  targetId: string | null;
  /** The target's name at that moment, so it still reads right after a rename or a delete. */
  targetName: string | null;
}

/** The Activity page's filters. Each is optional: a missing one doesn't filter. */
export interface ActivityFilters {
  userId?: string;
  targetType?: string;
  action?: ActivityAction;
  /** ISO instants: from is included, to is not. */
  from?: string;
  to?: string;
}

/** The filters plus the page to show (from 0). */
export interface ActivityQuery extends ActivityFilters {
  page: number;
}
