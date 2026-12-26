import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, tap, throwError } from 'rxjs';
import { MeetingTypeDetail, MeetingTypeRequest, MeetingTypeSummary } from '../models/meeting-type';
import { API_BASE_URL, backendUnavailableError } from '../tokens/api-base-url';

/**
 * The catalog of meeting types churches choose from. Every signed-in user reads it, owners and
 * editors add types, and only owners change them. Every write reloads the list.
 */
@Service()
export class MeetingTypeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url =
    this.baseUrl === null ? null : `${this.baseUrl}/api/dashboard/meeting-types`;

  /** Every type. Without a backend it stays idle with an empty list. */
  public readonly meetingTypes = httpResource<MeetingTypeSummary[]>(() => this.url ?? undefined, {
    defaultValue: [],
  });

  /**
   * The names and churches of the type `id` returns; no request while it returns undefined. Call it
   * where `inject()` works (e.g. a component's field): the resource is destroyed with that component.
   */
  public detailResource(
    id: () => string | undefined,
  ): HttpResourceRef<MeetingTypeDetail | undefined> {
    return httpResource<MeetingTypeDetail>(() => {
      const chosenId = id();
      if (this.url === null || chosenId === undefined) {
        return undefined;
      }
      return `${this.url}/${chosenId}`;
    });
  }

  /** Adds a type; churches can use it from then on. */
  public create(body: MeetingTypeRequest): Observable<MeetingTypeDetail> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .post<MeetingTypeDetail>(this.url, body)
      .pipe(tap(() => this.meetingTypes.reload()));
  }

  /** Replaces all of a type's names, in every church that uses it. */
  public update(id: string, body: MeetingTypeRequest): Observable<MeetingTypeDetail> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .put<MeetingTypeDetail>(`${this.url}/${id}`, body)
      .pipe(tap(() => this.meetingTypes.reload()));
  }

  /** Moves every meeting of a type to `replacementId`, then deletes the type. */
  public replace(id: string, replacementId: string): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .post<void>(`${this.url}/${id}/replace`, { replacementId })
      .pipe(tap(() => this.meetingTypes.reload()));
  }

  /** Deletes a type; refused with MEETING_TYPE_IN_USE while any church uses it, trash included. */
  public delete(id: string): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.meetingTypes.reload()));
  }
}
