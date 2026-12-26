import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { DashboardImage, ImageKind, ImageTranslation } from '../models/dashboard-church';
import { API_BASE_URL, backendUnavailableError } from '../tokens/api-base-url';

/**
 * A church's photos. Owners and editors change them, and each request is on the website at once.
 * Reading them comes with the church (`DashboardChurchService.detailResource`).
 */
@Service()
export class ChurchImageService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** Adds a photo made by `PhotoConverterService`: a new cover, or the gallery's last photo. */
  public upload(
    churchId: string,
    kind: ImageKind,
    photo: Blob,
    translations: ImageTranslation[],
  ): Observable<DashboardImage> {
    if (this.baseUrl === null) {
      return throwError(backendUnavailableError);
    }
    const body = new FormData();
    body.append('file', photo, 'photo.webp');
    // A Blob, not a string: it is the only way to give one part its own type, and the API needs it
    const data = JSON.stringify({ kind, translations });
    body.append('data', new Blob([data], { type: 'application/json' }));
    return this.http.post<DashboardImage>(`${this.urlOf(churchId)}/images`, body);
  }

  /** Saves every text of a photo: a language left out is deleted. */
  public updateTexts(
    churchId: string,
    imageId: string,
    translations: ImageTranslation[],
  ): Observable<DashboardImage> {
    if (this.baseUrl === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.put<DashboardImage>(`${this.urlOf(churchId)}/images/${imageId}`, {
      translations,
    });
  }

  /** `imageIds`: every photo of the gallery, the first shown first. */
  public reorderGallery(churchId: string, imageIds: string[]): Observable<DashboardImage[]> {
    if (this.baseUrl === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.put<DashboardImage[]>(`${this.urlOf(churchId)}/gallery`, { imageIds });
  }

  /** For good: photos don't go to the trash. */
  public delete(churchId: string, imageId: string): Observable<void> {
    if (this.baseUrl === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.delete<void>(`${this.urlOf(churchId)}/images/${imageId}`);
  }

  private urlOf(churchId: string): string {
    return `${this.baseUrl}/api/dashboard/churches/${churchId}`;
  }
}
