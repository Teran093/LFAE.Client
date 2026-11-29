import { httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Country } from '../models/country.model';
import { API_BASE_URL } from '../../core/tokens/api-base-url';

/** Reads the list of countries from the API. */
@Service()
export class CountryService {
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = this.baseUrl === null ? null : `${this.baseUrl}/api/countries`;

  // TODO: pass the visitor's language (?lang=) once there is an i18n system
  /** Every country, sorted by name. Idle with an empty list without a backend. */
  public readonly countries = httpResource<Country[]>(() => this.url ?? undefined, {
    defaultValue: [],
  });
}
