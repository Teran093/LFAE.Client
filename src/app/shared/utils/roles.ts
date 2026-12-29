import { UserRole } from '../../core/models/current-user';

// These only decide what to show: the API checks the role too

/** Whether this role may change churches. */
export function canEditChurches(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'editor';
}

/** Whether this role may move events to the trash. Everyone adds, changes and publishes them. */
export function canTrashEvents(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'editor';
}
