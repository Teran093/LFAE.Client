import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, tap, throwError } from 'rxjs';
import { TrashedChurch } from '../models/dashboard-church';
import { API_BASE_URL, backendUnavailableError } from '../tokens/api-base-url';

/**
 * The churches in the trash. Inject it only where owners get in: it loads its list at once, and the
 * API refuses anyone else.
 */
@Service()
export class ChurchTrashService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url =
    this.baseUrl === null ? null : `${this.baseUrl}/api/dashboard/churches/trash`;

  /**
   * The next one to be deleted for good comes first. Without a backend it stays idle with an empty
   * list.
   */
  public readonly churches = httpResource<TrashedChurch[]>(() => this.url ?? undefined, {
    defaultValue: [],
  });

  /** Puts a church back on the website as it was. */
  public restore(id: string): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .post<void>(`${this.url}/${id}/restore`, null)
      .pipe(tap(() => this.churches.reload()));
  }

  /** Deletes a church and its photos. It can't be undone. */
  public deleteForGood(id: string): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.churches.reload()));
  }
}
