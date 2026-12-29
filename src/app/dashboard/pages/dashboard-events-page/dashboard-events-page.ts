import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardEventSummary, RegistrationStatus } from '../../../core/models/dashboard-event';
import { DashboardEventService } from '../../../core/services/dashboard-event.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { Button } from '../../../shared/components/button/button';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { formatDateRange } from '../../../shared/utils/dates';
import { reloadOnReturn } from '../../../shared/utils/reload-on-return';
import { searchText } from '../../../shared/utils/search-text';
import { ChipGroup, ChipOption } from '../../components/chip-group/chip-group';

type Period = 'upcoming' | 'past';

/** Said only when people have to register. */
// TODO: i18n
const REGISTRATION_LABELS: Record<RegistrationStatus, string | null> = {
  not_needed: null,
  coming_soon: 'Registration coming soon',
  open: 'Registration open',
  closed: 'Registration closed',
};

/** The ministry's events, drafts and past ones too. Every signed-in user adds and changes them. */
@Component({
  imports: [Button, ButtonLink, ChipGroup, EmptyState, IconDirective, RouterLink],
  selector: 'app-dashboard-events-page',
  templateUrl: './dashboard-events-page.html',
})
export class DashboardEventsPage {
  private readonly searchBox = viewChild<ElementRef<HTMLInputElement>>('searchBox');

  protected readonly events = inject(DashboardEventService).events;

  /** The events, or none while loading or after an error (value() throws in that state). */
  protected readonly list = computed(() => (this.events.hasValue() ? this.events.value() : []));

  protected readonly period = signal<Period>('upcoming');
  protected readonly search = signal('');

  // TODO: i18n
  protected readonly periods = computed<ChipOption<Period>[]>(() => {
    const past = this.list().filter((event) => event.over).length;
    return [
      { value: 'upcoming', label: 'Upcoming', count: this.list().length - past },
      { value: 'past', label: 'Past', count: past },
    ];
  });

  /** The chosen period's events that match the search, ready to show. */
  protected readonly visibleEvents = computed(() => {
    const query = searchText(this.search());
    return this.list()
      .filter((event) => event.over === (this.period() === 'past') && matches(event, query))
      .map((event) => ({
        ...event,
        days: formatDateRange(event.startDate, event.endDate ?? undefined),
        registrationLabel: REGISTRATION_LABELS[event.registration],
      }));
  });

  constructor() {
    // The service keeps its list while the app is open, so another page or person may have changed
    // it. This does nothing the first time, while the list is still loading.
    this.events.reload();
    reloadOnReturn(this.events);
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected clearSearch(): void {
    this.search.set('');
    // The pressed button disappears, so the keyboard focus needs another place
    this.searchBox()?.nativeElement.focus();
  }
}

/** `query` is already normalized; an empty one matches every event. */
function matches(event: DashboardEventSummary, query: string): boolean {
  return [event.title, event.city, event.church ?? ''].some((text) =>
    searchText(text).includes(query),
  );
}
