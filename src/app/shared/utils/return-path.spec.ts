import { isDashboardReturnPath } from './return-path';

describe('isDashboardReturnPath', () => {
  it('accepts dashboard pages, with their query and fragment', () => {
    expect(isDashboardReturnPath('/dashboard/events')).toBe(true);
    expect(isDashboardReturnPath('/dashboard/events/12?tab=letters#top')).toBe(true);
  });

  it('rejects the dashboard home and the login page, where returning is pointless', () => {
    expect(isDashboardReturnPath('/dashboard')).toBe(false);
    expect(isDashboardReturnPath('/dashboard/')).toBe(false);
    expect(isDashboardReturnPath('/dashboard?x=1')).toBe(false);
    expect(isDashboardReturnPath('/dashboard/login?error=expired')).toBe(false);
  });

  it('rejects anything outside the dashboard or outside the site', () => {
    expect(isDashboardReturnPath('/events')).toBe(false);
    expect(isDashboardReturnPath('/dashboardx/events')).toBe(false);
    expect(isDashboardReturnPath('https://example.com/dashboard/events')).toBe(false);
    expect(isDashboardReturnPath('//example.com/dashboard/events')).toBe(false);
    expect(isDashboardReturnPath('/dashboard/\\example.com')).toBe(false);
  });
});
