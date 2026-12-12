import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../models/current-user';
import { AuthService } from '../services/auth.service';

/**
 * Lets in only the roles listed in the route's `data.roles` (no list: every signed-in user;
 * an empty list: nobody). Runs after authGuard, so the user is already loaded. It only decides
 * what to show: the API checks the role again on every request.
 */
export const roleGuard: CanActivateFn = (route, _state) => {
  const roles = route.data['roles'] as UserRole[] | undefined;
  if (!roles) {
    return true;
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const currentUserRole = auth.user()?.role;
  if (currentUserRole && roles.includes(currentUserRole)) {
    return true;
  }

  return router.createUrlTree(['/dashboard']);
};
