import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, tap, throwError } from 'rxjs';
import {
  ChurchRequest,
  DashboardChurch,
  DashboardChurchSummary,
  SlugSource,
  SlugSuggestion,
} from '../models/dashboard-church';
import { API_BASE_URL, backendUnavailableError } from '../tokens/api-base-url';

/**
 * The churches as the dashboard manages them; the public site reads `ChurchService`. Every
 * signed-in user reads them; owners and editors change them. Every write reloads the list.
 */
@Service()
export class DashboardChurchService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = this.baseUrl === null ? null : `${this.baseUrl}/api/dashboard/churches`;

  /**
   * Every church outside the trash, sorted by country and city. Without a backend it stays idle
   * with an empty list.
   */
  public readonly churches = httpResource<DashboardChurchSummary[]>(() => this.url ?? undefined, {
    defaultValue: [],
  });

  /**
   * Everything about the church `id` returns; no request while it returns undefined. Call it where
   * `inject()` works (e.g. a component's field): the resource is destroyed with that component.
   */
  public detailResource(
    id: () => string | undefined,
  ): HttpResourceRef<DashboardChurch | undefined> {
    return httpResource<DashboardChurch>(() => {
      const chosenId = id();
      if (this.url === null || chosenId === undefined) {
        return undefined;
      }
      return `${this.url}/${chosenId}`;
    });
  }

  /**
   * A free slug for what `typed` returns; no request while it returns undefined. Owners and editors
   * only. Call it like `detailResource`.
   */
  public slugSuggestionResource(
    typed: () => SlugSource | undefined,
  ): HttpResourceRef<SlugSuggestion | undefined> {
    return httpResource<SlugSuggestion>(() => {
      const source = typed();
      if (this.url === null || source === undefined) {
        return undefined;
      }
      return {
        url: `${this.url}/slug-suggestion`,
        params: { city: source.city, name: source.name },
      };
    });
  }

  /** Adds a church, shown on the website at once. */
  public create(body: ChurchRequest): Observable<DashboardChurch> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.post<DashboardChurch>(this.url, body).pipe(tap(() => this.churches.reload()));
  }

  /** Saves the whole form: whatever it leaves out is deleted. */
  public update(id: string, body: ChurchRequest): Observable<DashboardChurch> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .put<DashboardChurch>(`${this.url}/${id}`, body)
      .pipe(tap(() => this.churches.reload()));
  }

  /** Takes a church off the website; owners can restore it from the trash. */
  public moveToTrash(id: string): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.churches.reload()));
  }
}
