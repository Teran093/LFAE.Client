import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { ImageFraming } from '../models/church';
import { DashboardImage, ImageTranslation } from '../models/dashboard-church';
import { API_BASE_URL, backendUnavailableError } from '../tokens/api-base-url';

/**
 * An event's cover. Every signed-in user changes it. Reading it comes with the event
 * (`DashboardEventService.detailResource`).
 */
@Service()
export class EventCoverService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** Adds a photo made by `PhotoConverterService`, in place of the cover the event had. */
  public upload(
    eventId: string,
    photo: Blob,
    translations: ImageTranslation[],
    framing: ImageFraming,
  ): Observable<DashboardImage> {
    if (this.baseUrl === null) {
      return throwError(backendUnavailableError);
    }
    const body = new FormData();
    body.append('file', photo, 'photo.webp');
    // A Blob, not a string: it is the only way to give one part its own type, and the API needs it
    const data = JSON.stringify({ translations, framing });
    body.append('data', new Blob([data], { type: 'application/json' }));
    return this.http.post<DashboardImage>(this.urlOf(eventId), body);
  }

  /** Saves its framing and every text: a language left out is deleted. */
  public update(
    eventId: string,
    imageId: string,
    translations: ImageTranslation[],
    framing: ImageFraming,
  ): Observable<DashboardImage> {
    if (this.baseUrl === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.put<DashboardImage>(`${this.urlOf(eventId)}/${imageId}`, {
      translations,
      framing,
    });
  }

  /** For good: photos don't go to the trash. */
  public delete(eventId: string, imageId: string): Observable<void> {
    if (this.baseUrl === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.delete<void>(`${this.urlOf(eventId)}/${imageId}`);
  }

  private urlOf(eventId: string): string {
    return `${this.baseUrl}/api/dashboard/events/${eventId}/cover`;
  }
}
