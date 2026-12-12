import { httpResource } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { ActivityEntry, ActivityFilters, ActivityQuery } from '../models/activity';
import { Page } from '../models/page';
import { API_BASE_URL } from '../tokens/api-base-url';

/** Lines per page (the API accepts 1 to 100). */
export const ACTIVITY_PAGE_SIZE = 50;

/** What `entries` holds before the first answer, or without a backend. */
const EMPTY_PAGE: Page<ActivityEntry> = {
  content: [],
  page: 0,
  size: ACTIVITY_PAGE_SIZE,
  totalElements: 0,
  totalPages: 0,
};

/**
 * The dashboard's activity log (owners only; the API refuses anyone else), newest first.
 * The Activity page changes the filters or the page; `entries` then loads the matching lines.
 */
@Service()
export class ActivityService {
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = this.baseUrl === null ? null : `${this.baseUrl}/api/dashboard/activity`;
  private readonly currentQuery = signal<ActivityQuery>({ page: 0 });

  /** The filters and the page being shown. */
  public readonly query = this.currentQuery.asReadonly();

  /**
   * The page of lines for `query`. It reads that signal, so every change sends a new request
   * (and cancels one still running). Without a backend it stays idle with an empty page.
   */
  public readonly entries = httpResource<Page<ActivityEntry>>(
    () => {
      if (this.url === null) {
        return undefined;
      }
      const { page, ...filters } = this.currentQuery();
      return {
        url: this.url,
        params: { ...this.withoutEmpty(filters), page, size: ACTIVITY_PAGE_SIZE },
      };
    },
    { defaultValue: EMPTY_PAGE },
  );

  /** Replaces the filters and goes back to the first page: the old page number may not exist. */
  public setFilters(filters: ActivityFilters): void {
    this.currentQuery.set({ ...filters, page: 0 });
  }

  public setPage(page: number): void {
    this.currentQuery.update((query) => ({ ...query, page }));
  }

  /** Drops the filters left empty: `?userId=` would be a 400, as it isn't a valid id. */
  private withoutEmpty(filters: ActivityFilters): Record<string, string> {
    return Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value !== undefined && value !== ''),
    );
  }
}
