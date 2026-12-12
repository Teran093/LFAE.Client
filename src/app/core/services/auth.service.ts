import { HttpClient, HttpContext, HttpContextToken } from '@angular/common/http';
import { inject, PLATFORM_ID, Service, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { catchError, Observable, of, tap, throwError } from 'rxjs';
import { AppError } from '../errors/app-error';
import { CurrentUser } from '../models/current-user';
import { API_BASE_URL, backendUnavailableError } from '../tokens/api-base-url';
import { isDashboardReturnPath } from '../../shared/utils/return-path';

/** Set on a request whose 401 the caller handles itself, so authInterceptor leaves it alone. */
export const SKIP_AUTH_REDIRECT = new HttpContextToken<boolean>(() => false);

const RETURN_PATH_KEY = 'lfae.dashboard.returnPath';

/** Who is signed in to the dashboard, signing out, and the page to reopen after signing in. */
@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly currentUser = signal<CurrentUser | null>(null);

  /** The signed-in user; null until authGuard has checked, and after signing out. */
  public readonly user = this.currentUser.asReadonly();
  /** False when no backend is deployed, so nobody can sign in yet. */
  public readonly isAvailable = this.baseUrl !== null;
  /** Starts the Google sign-in. Open it with a full page load: the API answers it, not the router. */
  public readonly googleSignInUrl = `${this.baseUrl ?? ''}/api/oauth2/authorization/google`;

  /** Asks the API who is signed in. Emits null when nobody is (401); other errors pass through. */
  public loadUser(): Observable<CurrentUser | null> {
    if (this.baseUrl === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .get<CurrentUser>(`${this.baseUrl}/api/me`, { context: skipAuthRedirect() })
      .pipe(
        tap((user) => this.currentUser.set(user)),
        catchError((error: unknown) => {
          if (error instanceof AppError && error.httpStatus === 401) {
            this.currentUser.set(null);
            return of(null);
          }
          return throwError(() => error);
        }),
      );
  }

  /** Ends the session on the server. The API answers 204 even if it had already ended. */
  public logout(): Observable<void> {
    if (this.baseUrl === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .post<void>(`${this.baseUrl}/api/logout`, null, { context: skipAuthRedirect() })
      .pipe(
        tap(() => {
          this.currentUser.set(null);
          // A page remembered for this person must not open for whoever signs in next
          this.takeReturnPath();
        }),
      );
  }

  /** Forgets the user after the API said their session has ended. */
  public clearUser(): void {
    this.currentUser.set(null);
  }

  /** Remembers a dashboard page to reopen after signing in. Anything else is ignored. */
  public rememberReturnPath(url: string): void {
    if (this.isBrowser && isDashboardReturnPath(url)) {
      this.storage()?.setItem(RETURN_PATH_KEY, url);
    }
  }

  /** Returns the remembered page once, then forgets it. */
  public takeReturnPath(): string | null {
    const storage = this.isBrowser ? this.storage() : null;
    const url = storage?.getItem(RETURN_PATH_KEY) ?? null;
    storage?.removeItem(RETURN_PATH_KEY);
    // Checked again: anything could have written to sessionStorage meanwhile
    return url !== null && isDashboardReturnPath(url) ? url : null;
  }

  /** sessionStorage, or null where the browser blocks it (some private modes throw on access). */
  private storage(): Storage | null {
    try {
      return sessionStorage;
    } catch {
      return null;
    }
  }
}

function skipAuthRedirect(): HttpContext {
  return new HttpContext().set(SKIP_AUTH_REDIRECT, true);
}
