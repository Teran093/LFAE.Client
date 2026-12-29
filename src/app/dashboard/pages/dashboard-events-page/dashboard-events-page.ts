import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  DashboardEvent,
  DashboardEventSummary,
  RegistrationStatus,
} from '../../../core/models/dashboard-event';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardEventService } from '../../../core/services/dashboard-event.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { Button } from '../../../shared/components/button/button';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { formatDateRange } from '../../../shared/utils/dates';
import { reloadOnReturn } from '../../../shared/utils/reload-on-return';
import { canTrashEvents } from '../../../shared/utils/roles';
import { searchText } from '../../../shared/utils/search-text';
import { ChipGroup, ChipOption } from '../../components/chip-group/chip-group';
import { DuplicateEventDialog } from '../../components/duplicate-event-dialog/duplicate-event-dialog';
import { MoveToTrashDialog } from '../../components/move-to-trash-dialog/move-to-trash-dialog';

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
  imports: [
    Button,
    ButtonLink,
    ChipGroup,
    DuplicateEventDialog,
    EmptyState,
    IconDirective,
    MoveToTrashDialog,
    RouterLink,
  ],
  selector: 'app-dashboard-events-page',
  templateUrl: './dashboard-events-page.html',
})
export class DashboardEventsPage {
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private readonly trashDialog = viewChild(MoveToTrashDialog);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly searchBox = viewChild<ElementRef<HTMLInputElement>>('searchBox');

  protected readonly events = inject(DashboardEventService).events;

  protected readonly isOwner = computed(() => this.auth.user()?.role === 'owner');
  protected readonly canTrash = computed(() => canTrashEvents(this.auth.user()?.role));

  /**
   * Moved to the trash here: hidden at once, without waiting for the list to load again. It holds
   * the objects, not their ids: a new list brings new objects, so a restored event shows again.
   */
  private readonly gone = signal<readonly DashboardEventSummary[]>([]);

  /** The events, or none while loading or after an error (value() throws in that state). */
  protected readonly list = computed(() => {
    const events = this.events.hasValue() ? this.events.value() : [];
    return events.filter((event) => !this.gone().includes(event));
  });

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

  protected askToMove({ id, title }: DashboardEventSummary): void {
    this.trashDialog()?.open({ id, name: title });
  }

  protected onMovedToTrash(id: string): void {
    const moved = this.list().filter((event) => event.id === id);
    this.gone.update((events) => [...events, ...moved]);
    // The pressed button goes with its event, so the keyboard focus needs another place
    this.title().nativeElement.focus();
  }

  /** Opens the copy: its texts may name the year or the place of the original. */
  protected onDuplicated({ id, translations }: DashboardEvent): void {
    // TODO: i18n
    this.notifications.success(`This is the copy of ${translations[0]?.title}. It is a draft.`);
    void this.router.navigate(['/dashboard/events', id]);
  }
}

/** `query` is already normalized; an empty one matches every event. */
function matches(event: DashboardEventSummary, query: string): boolean {
  return [event.title, event.city, event.church ?? ''].some((text) =>
    searchText(text).includes(query),
  );
}
