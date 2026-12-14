import { UserRole } from './current-user';

/** A dashboard user as owners see it on the Users page (`GET /api/dashboard/users`). */
export interface DashboardUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  /** False once an owner deactivates them: they can't sign in, but their history stays. */
  active: boolean;
  /** Whether a Google account is linked yet (it links on their first sign-in); never which one. */
  linkedToGoogle: boolean;
  /** ISO instant; null until their first sign-in. */
  lastLoginAt: string | null;
  /** ISO instant. */
  createdAt: string;
}

/** What an owner sends to add a user. The API sets the id, `active` and the dates. */
export interface CreateUserRequest {
  email: string;
  displayName: string;
  role: UserRole;
}

/** A PATCH: send only the fields that change; a missing one is left as it is. */
export type UpdateUserRequest = Partial<
  Pick<DashboardUser, 'email' | 'displayName' | 'role' | 'active'>
>;
