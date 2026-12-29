import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, tap, throwError } from 'rxjs';
import { SlugSuggestion } from '../models/dashboard-church';
import {
  DashboardEvent,
  DashboardEventSummary,
  DuplicateEventRequest,
  EventRequest,
  EventSlugSource,
} from '../models/dashboard-event';
import { API_BASE_URL, backendUnavailableError } from '../tokens/api-base-url';

/**
 * The events as the dashboard manages them; the public site reads `EventService`. Every signed-in
 * user reads, writes and publishes them; owners and editors move them to the trash. Every write reloads the list.
 */
@Service()
export class DashboardEventService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = this.baseUrl === null ? null : `${this.baseUrl}/api/dashboard/events`;

  /**
   * Every event outside the trash: those to come first, the soonest first, then the past ones, the
   * latest first. Without a backend it stays idle with an empty list.
   */
  public readonly events = httpResource<DashboardEventSummary[]>(() => this.url ?? undefined, {
    defaultValue: [],
  });

  /**
   * Everything about the event `id` returns; no request while it returns undefined. Call it where
   * `inject()` works (e.g. a component's field): the resource is destroyed with that component.
   */
  public detailResource(id: () => string | undefined): HttpResourceRef<DashboardEvent | undefined> {
    return httpResource<DashboardEvent>(() => {
      const chosenId = id();
      if (this.url === null || chosenId === undefined) {
        return undefined;
      }
      return `${this.url}/${chosenId}`;
    });
  }

  /** A free slug for what `typed` returns; no request while it's undefined. See `detailResource`. */
  public slugSuggestionResource(
    typed: () => EventSlugSource | undefined,
  ): HttpResourceRef<SlugSuggestion | undefined> {
    return httpResource<SlugSuggestion>(() => {
      const source = typed();
      if (this.url === null || source === undefined) {
        return undefined;
      }
      const params: Record<string, string | number> = { title: source.title };
      if (source.year !== null) {
        params['year'] = source.year;
      }
      return { url: `${this.url}/slug-suggestion`, params };
    });
  }

  /** Adds an event as a draft: it isn't on the website until it's published. */
  public create(body: EventRequest): Observable<DashboardEvent> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.post<DashboardEvent>(this.url, body).pipe(tap(() => this.events.reload()));
  }

  /** Saves the whole form: whatever it leaves out is deleted. */
  public update(id: string, body: EventRequest): Observable<DashboardEvent> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .put<DashboardEvent>(`${this.url}/${id}`, body)
      .pipe(tap(() => this.events.reload()));
  }

  /** Puts an event on the website, or takes it off. */
  public setPublished(id: string, published: boolean): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .put<void>(`${this.url}/${id}/published`, { published })
      .pipe(tap(() => this.events.reload()));
  }

  /** Adds a draft like this event on other days, with its own copy of the cover. */
  public duplicate(id: string, days: DuplicateEventRequest): Observable<DashboardEvent> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .post<DashboardEvent>(`${this.url}/${id}/duplicate`, days)
      .pipe(tap(() => this.events.reload()));
  }

  /** Takes an event off the website; owners can restore it from the trash. Owners and editors only. */
  public moveToTrash(id: string): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.events.reload()));
  }
}
