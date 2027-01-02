import { httpResource, HttpResourceRef } from '@angular/common/http';
import { computed, inject, Service } from '@angular/core';
import { injectIsBuildTime } from '../../shared/utils/build-time';
import { ChurchDetail, ChurchSummary } from '../models/church';
import { API_BASE_URL } from '../tokens/api-base-url';

/** The churches as visitors see them. The dashboard has its own service. */
@Service()
export class ChurchService {
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = this.baseUrl === null ? null : `${this.baseUrl}/api/churches`;
  private readonly isBuildTime = injectIsBuildTime();

  /** Every church, by country and then by city. */
  public readonly churches = httpResource<ChurchSummary[]>(
    () => (this.isBuildTime ? undefined : (this.url ?? undefined)),
    { defaultValue: [] },
  );

  /** The churches, or none while loading or after an error (value() throws in that state). */
  public readonly list = computed(() => (this.churches.hasValue() ? this.churches.value() : []));

  /** A church of the list by its slug. */
  public find(slug: string): ChurchSummary | undefined {
    return this.list().find((church) => church.slug === slug);
  }

  /**
   * The page of the church `slug` returns. Call it where `inject()` works (e.g. a component's
   * field): the resource is destroyed with whoever creates it.
   */
  public detailResource(slug: () => string): HttpResourceRef<ChurchDetail | undefined> {
    return httpResource<ChurchDetail>(() =>
      this.url === null ? undefined : `${this.url}/${encodeURIComponent(slug())}`,
    );
  }
}
