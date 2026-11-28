import { HttpClient, httpResource } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Language, LanguageUpdate } from '../models/language.model';
import { Observable, tap, throwError } from 'rxjs';
import { API_BASE_URL, backendUnavailableError } from '../../core/tokens/api-base-url';

/** Reads and updates the site languages from the API. */
@Service()
export class LanguageService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = this.baseUrl === null ? null : `${this.baseUrl}/api/languages`;
  // TODO: Set the default to english but with a type
  /** Language in which the API returns the language names. */
  private readonly displayLang = signal<string | undefined>(undefined);

  /**
   * All languages, active or not. Reloads automatically when `displayLang` changes.
   * Without a backend it stays idle with an empty list.
   */
  public readonly languages = httpResource<Language[]>(
    () => {
      if (this.url === null) {
        return undefined;
      }
      const lang = this.displayLang();
      const params: Record<string, string | boolean> = { onlyActives: false };
      if (lang) {
        params['lang'] = lang;
      }
      return { url: this.url, params };
    },
    { defaultValue: [] },
  );

  public readonly activeLanguages = computed(() =>
    this.languages.hasValue() ? this.languages.value().filter((l) => l.active) : [],
  );

  /** Saves a language's settings, then reloads the list. */
  public update(code: string, body: LanguageUpdate): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    const updateUrl = `${this.url}/${code}`;
    return this.http.put<void>(updateUrl, body).pipe(tap(() => this.languages.reload()));
  }
}
