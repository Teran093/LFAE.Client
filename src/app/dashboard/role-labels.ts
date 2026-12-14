import { UserRole } from '../core/models/current-user';

/** How each role is written in the dashboard (sidebar card, Users page). */
// TODO: i18n
export const ROLE_LABELS: Record<UserRole, string> = {
  owner: 'Owner',
  editor: 'Editor',
  contributor: 'Contributor',
};

/**
 * The roles to choose from in the user form, from fewest to most permissions: owner last, with
 * its warning, so nobody picks it by accident. What each may do is decided in LFAE.Api.
 */
// TODO: i18n
export const ROLE_OPTIONS: { value: UserRole; label: string; description: string }[] = [
  {
    value: 'contributor',
    label: ROLE_LABELS.contributor,
    description: 'Creates and edits events.',
  },
  {
    value: 'editor',
    label: ROLE_LABELS.editor,
    description: 'Creates, edits and deletes events, churches and images.',
  },
  {
    value: 'owner',
    label: ROLE_LABELS.owner,
    description: "Everything, including users and activity. This role can't be taken away later.",
  },
];
