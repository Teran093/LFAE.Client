import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { roleGuard } from './role.guard';
import { AuthService } from '../services/auth.service';
import { CurrentUser, UserRole } from '../models/current-user';

const STATE = {} as RouterStateSnapshot;

/** A route as the guard sees it: only its data matters. */
function routeWith(roles?: UserRole[]): ActivatedRouteSnapshot {
  return { data: roles ? { roles } : {} } as unknown as ActivatedRouteSnapshot;
}

describe('roleGuard', () => {
  // Stands in for AuthService.user, which authGuard has already filled in
  const user = signal<CurrentUser | null>(null);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: { user } }],
    });
  });

  /** Runs the guard with this role signed in (null: nobody). */
  function runGuard(route: ActivatedRouteSnapshot, role: UserRole | null): unknown {
    user.set(role ? { id: '1', email: 'someone@example.com', displayName: 'Someone', role } : null);
    return TestBed.runInInjectionContext(() => roleGuard(route, STATE));
  }

  /** The URL a redirect points to, or null if the guard let the person in. */
  function redirectOf(result: unknown): string | null {
    return result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : null;
  }

  it('lets every signed-in user into a route without roles', () => {
    expect(runGuard(routeWith(), 'contributor')).toBe(true);
  });

  it('lets in a role that is on the list', () => {
    expect(runGuard(routeWith(['owner']), 'owner')).toBe(true);
    expect(runGuard(routeWith(['owner', 'editor']), 'editor')).toBe(true);
  });

  it('sends a role that is not on the list to the dashboard home', () => {
    expect(redirectOf(runGuard(routeWith(['owner']), 'editor'))).toBe('/dashboard');
    expect(redirectOf(runGuard(routeWith(['owner']), 'contributor'))).toBe('/dashboard');
  });

  it('lets nobody into a route with an empty list', () => {
    expect(redirectOf(runGuard(routeWith([]), 'owner'))).toBe('/dashboard');
  });

  it('keeps out a missing user instead of letting them through', () => {
    expect(redirectOf(runGuard(routeWith(['owner']), null))).toBe('/dashboard');
  });
});
