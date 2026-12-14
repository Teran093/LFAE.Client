/** One page of a long list, as the API sends it (its PageResponse). `page` counts from 0. */
export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
