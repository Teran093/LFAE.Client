import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, tap, throwError } from 'rxjs';
import {
  CountryDetail,
  CountrySummary,
  CreateCountryRequest,
  UpdateCountryRequest,
} from '../models/country';
import { API_BASE_URL, backendUnavailableError } from '../tokens/api-base-url';

/**
 * Lists and manages the countries churches can be in. Every signed-in user reads them; only
 * owners change them (the API refuses anyone else). Every write reloads the list.
 */
@Service()
export class CountryService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = this.baseUrl === null ? null : `${this.baseUrl}/api/dashboard/countries`;

  /** Every country, sorted by name. Without a backend it stays idle with an empty list. */
  public readonly countries = httpResource<CountrySummary[]>(() => this.url ?? undefined, {
    defaultValue: [],
  });

  /**
   * The names and churches of the country `code` returns; no request while it returns undefined.
   * Call it where `inject()` works (e.g. a component's field): the resource is destroyed with
   * that component. It only loads when the code changes; call its `reload()` to refresh.
   */
  public detailResource(
    code: () => string | undefined,
  ): HttpResourceRef<CountryDetail | undefined> {
    return httpResource<CountryDetail>(() => {
      const chosenCode = code();
      if (this.url === null || chosenCode === undefined) {
        return undefined;
      }
      return `${this.url}/${chosenCode}`;
    });
  }

  /**
   * The ISO codes not added yet, for the "Add country" select; no request until `needed` returns
   * true. Call it like `detailResource`.
   */
  public availableCodesResource(needed: () => boolean): HttpResourceRef<string[]> {
    return httpResource<string[]>(
      () => {
        if (this.url === null || !needed()) {
          return undefined;
        }
        return `${this.url}/available`;
      },
      { defaultValue: [] },
    );
  }

  /** Adds a country; churches can use it from then on. */
  public create(body: CreateCountryRequest): Observable<CountryDetail> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.post<CountryDetail>(this.url, body).pipe(tap(() => this.countries.reload()));
  }

  /** Replaces all of a country's names. */
  public update(code: string, body: UpdateCountryRequest): Observable<CountryDetail> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http
      .put<CountryDetail>(`${this.url}/${code}`, body)
      .pipe(tap(() => this.countries.reload()));
  }

  /** Deletes a country; refused with COUNTRY_IN_USE while any church uses it, trash included. */
  public delete(code: string): Observable<void> {
    if (this.url === null) {
      return throwError(backendUnavailableError);
    }
    return this.http.delete<void>(`${this.url}/${code}`).pipe(tap(() => this.countries.reload()));
  }
}
