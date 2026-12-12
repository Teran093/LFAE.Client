import { UserRole } from '../core/models/current-user';

/** How each role is written in the dashboard (sidebar card, Users page). */
// TODO: i18n
export const ROLE_LABELS: Record<UserRole, string> = {
  owner: 'Owner',
  editor: 'Editor',
  contributor: 'Contributor',
};
