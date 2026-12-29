import { Route } from '@angular/router';
import { DASHBOARD_ROUTES } from './dashboard.routes';
import { DASHBOARD_NAV } from './layout/dashboard-links';
import { roleGuard } from '../core/guards/role.guard';

/** The routes inside the dashboard layout, by path ('users', 'activity'…). */
function layoutRoutes(): Map<string, Route> {
  const layout = DASHBOARD_ROUTES.find((route) => route.path === '')!;
  return new Map(layout.children!.map((route) => [route.path!, route]));
}

describe('DASHBOARD_ROUTES', () => {
  it('keeps Users and Activity for owners', () => {
    for (const path of ['users', 'activity']) {
      const route = layoutRoutes().get(path)!;
      expect(route.canActivate).toContain(roleGuard);
      expect(route.data?.['roles']).toEqual(['owner']);
    }
  });

  it.each([
    ['churches/new', ['owner', 'editor']],
    ['churches/trash', ['owner']],
    ['events/trash', ['owner']],
  ])('opens %s only for %s, before churches/:id takes it', (path, roles) => {
    const route = layoutRoutes().get(path)!;
    expect(route.canActivate).toContain(roleGuard);
    expect(route.data?.['roles']).toEqual(roles);

    const paths = [...layoutRoutes().keys()];
    expect(paths.indexOf(path)).toBeLessThan(paths.indexOf('churches/:id'));
  });

  it('opens events/new before events/:id takes it', () => {
    const paths = [...layoutRoutes().keys()];
    expect(paths).toContain('events/new');
    expect(paths.indexOf('events/new')).toBeLessThan(paths.indexOf('events/:id'));
  });

  it('gives every sidebar link the same roles as its route', () => {
    const links = DASHBOARD_NAV.flatMap((group) => group.links);
    for (const link of links) {
      const path = link.link.replace(/^\/dashboard\/?/, '');
      const route = layoutRoutes().get(path)!;
      expect(route, link.link).toBeDefined();
      expect(route.data?.['roles'], link.link).toEqual(link.roles);
      if (link.roles) {
        expect(route.canActivate, link.link).toContain(roleGuard);
      }
    }
  });
});
