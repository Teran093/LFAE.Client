import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, tap, throwError } from 'rxjs';
import { TrashedEvent } from '../models/dashboard-event';
import { API_BASE_URL, backendUnavailableError } from '../tokens/api-base-url';

/**
 * The events in the trash. Inject it only where owners get in: it loads its list at once, and the
 * API refuses anyone else.
 */
@Service()
export class EventTrashService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url =
    this.baseUrl === null ? null : `${this.baseUrl}/api/dashboard/events/trash`;

  /**
   * The next one to be deleted for good comes first. Without a backend it stays idle with an empty
   * list.
   */
  public readonly events = httpResource<TrashedEvent[]>(() => this.url ?? undefined, {
    defaultValue: [],
  });

  /** Puts an event back as it was: on the website too if it was published. */
  public restore(id: string): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .post<void>(`${this.url}/${id}/restore`, null)
      .pipe(tap(() => this.events.reload()));
  }

  /** Deletes an event and its cover. It can't be undone. */
  public deleteForGood(id: string): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.events.reload()));
  }
}
