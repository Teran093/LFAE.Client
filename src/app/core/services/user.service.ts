import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, tap, throwError } from 'rxjs';
import { CreateUserRequest, DashboardUser, UpdateUserRequest } from '../models/dashboard-user';
import { API_BASE_URL, backendUnavailableError } from '../tokens/api-base-url';

/**
 * Lists and manages the dashboard's users (owners only; the API refuses anyone else).
 * Every write reloads the list, so the page always shows what the API has.
 */
@Service()
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = this.baseUrl === null ? null : `${this.baseUrl}/api/dashboard/users`;

  /**
   * Every user, active or not, in the API's order. The request starts the first time the
   * service is injected (on the Users page); without a backend it stays idle with an empty list.
   */
  public readonly users = httpResource<DashboardUser[]>(() => this.requestUrl(), {
    defaultValue: [],
  });

  /** Adds a user; they can sign in with Google from then on. Answers the new user. */
  public create(body: CreateUserRequest): Observable<DashboardUser> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.post<DashboardUser>(this.url, body).pipe(tap(() => this.users.reload()));
  }

  /** Changes name, email, role or `active` (deactivate / reactivate). Answers the user afterwards. */
  public update(id: string, body: UpdateUserRequest): Observable<DashboardUser> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .patch<DashboardUser>(`${this.url}/${id}`, body)
      .pipe(tap(() => this.users.reload()));
  }

  /** Signs the user out on every device; they stay active and can sign in again. */
  public revokeSessions(id: string): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.post<void>(`${this.url}/${id}/sessions/revoke`, null);
  }

  /**
   * Unlinks their Google account and ends their sessions: their next sign-in links whichever
   * Google account has their email (verified). Reloads the list, as `linkedToGoogle` changes.
   */
  public unlinkGoogle(id: string): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .post<void>(`${this.url}/${id}/google/unlink`, null)
      .pipe(tap(() => this.users.reload()));
  }

  /** What `users` asks for: the list's URL, or undefined (no request) when there's no backend. */
  private requestUrl(): string | undefined {
    if (this.url === null) {
      return undefined;
    }
    return this.url;
  }
}
