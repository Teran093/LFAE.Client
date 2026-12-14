import { httpResource, HttpResourceRequest } from '@angular/common/http';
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
   * The page of lines for `query`. `httpResource` runs `requestFor` again whenever a signal read
   * inside it changes (here `currentQuery`), and sends the new request. If the previous one is
   * still running, it's cancelled. Without a backend it stays idle with an empty page.
   */
  public readonly entries = httpResource<Page<ActivityEntry>>(() => this.requestFor(), {
    defaultValue: EMPTY_PAGE,
  });

  /** Replaces the filters and goes back to the first page: the old page number may not exist. */
  public setFilters(filters: ActivityFilters): void {
    const query: ActivityQuery = { ...filters, page: 0 };
    this.currentQuery.set(query);
  }

  public setPage(page: number): void {
    const query: ActivityQuery = { ...this.currentQuery(), page: page };
    this.currentQuery.set(query);
  }

  /** The request for the current query, or undefined (no request) when there's no backend. */
  private requestFor(): HttpResourceRequest | undefined {
    if (this.url === null) {
      return undefined;
    }
    const query = this.currentQuery();
    return { url: this.url, params: this.paramsFor(query) };
  }

  /**
   * The query as URL parameters, e.g. `?action=login&page=0&size=50`. Filters left empty are
   * skipped: `?userId=` would be a 400, as an empty text isn't a valid id.
   */
  private paramsFor(query: ActivityQuery): Record<string, string | number> {
    const params: Record<string, string | number> = {};
    if (query.userId) {
      params['userId'] = query.userId;
    }
    if (query.targetType) {
      params['targetType'] = query.targetType;
    }
    if (query.action) {
      params['action'] = query.action;
    }
    if (query.from) {
      params['from'] = query.from;
    }
    if (query.to) {
      params['to'] = query.to;
    }
    params['page'] = query.page;
    params['size'] = ACTIVITY_PAGE_SIZE;
    return params;
  }
}
