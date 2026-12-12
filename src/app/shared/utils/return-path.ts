/**
 * Whether a URL is a dashboard page worth returning to after signing in.
 * The API always sends people to /dashboard after Google, so the client keeps this path itself.
 */
export function isDashboardReturnPath(url: string): boolean {
  // Only paths of this site: '//other.site' or '/\other.site' would leave it
  if (url.startsWith('//') || url.includes('\\') || !/^\/dashboard(?:[/?#]|$)/.test(url)) {
    return false;
  }
  // Returning to the dashboard home (where Google lands anyway) or to the login page is pointless
  const path = url.split(/[?#]/)[0].replace(/\/+$/, '');
  return path !== '/dashboard' && path !== '/dashboard/login';
}
