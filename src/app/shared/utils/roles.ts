import { UserRole } from '../../core/models/current-user';

/** Whether this role may change churches. It only decides what to show: the API checks it too. */
export function canEditChurches(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'editor';
}
