/** What a dashboard user may do. The API enforces it; the client only uses it to decide what to show. */
export type UserRole = 'owner' | 'editor' | 'contributor';

/** The signed-in dashboard user, as `GET /api/me` returns it. */
export interface CurrentUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
}
