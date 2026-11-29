import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, tap, throwError } from 'rxjs';
import { API_BASE_URL, backendUnavailableError } from '../tokens/api-base-url';
import { AdminEvent, AdminEventSave, AdminEventSummary } from '../models/admin-event';

/** Dashboard management of events, with every translation. */
@Service()
export class EventAdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = this.baseUrl === null ? null : `${this.baseUrl}/api/admin/events`;

  /** Every event (drafts and past ones too), newest first. Idle without a backend. */
  public readonly events = httpResource<AdminEventSummary[]>(() => this.url ?? undefined, {
    defaultValue: [],
  });

  /**
   * Loads one event and reloads when `id` changes. Call it from a field initializer
   * (it needs an injection context). An undefined id (a new event) loads nothing.
   */
  public eventResource(id: () => string | undefined): HttpResourceRef<AdminEvent | undefined> {
    return httpResource<AdminEvent>(() => {
      const value = id();
      return this.url !== null && value ? `${this.url}/${value}` : undefined;
    });
  }

  public create(body: AdminEventSave): Observable<AdminEvent> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.post<AdminEvent>(this.url, body).pipe(tap(() => this.events.reload()));
  }

  /** Replaces the whole event. */
  public update(id: string, body: AdminEventSave): Observable<AdminEvent> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .put<AdminEvent>(`${this.url}/${id}`, body)
      .pipe(tap(() => this.events.reload()));
  }

  public delete(id: string): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.events.reload()));
  }
}
