import {
  Component,
  computed,
  ElementRef,
  inject,
  LOCALE_ID,
  signal,
  viewChild,
} from '@angular/core';
import { DatePipe, formatDate } from '@angular/common';
import { ActivityEntry, ActivityFilters } from '../../../core/models/activity';
import { ActivityService } from '../../../core/services/activity.service';
import { UserService } from '../../../core/services/user.service';
import { Button } from '../../../shared/components/button/button';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ChipGroup } from '../../components/chip-group/chip-group';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { reloadOnReturn } from '../../../shared/utils/reload-on-return';
import {
  ACTIVITY_KINDS,
  ActivityKind,
  ActivitySentence,
  describeActivity,
  REJECTION_REASONS,
} from '../../activity-labels';

/** The lines of one day, under a heading ("Today", "Monday 7 December 2026"). */
interface ActivityDay {
  key: string;
  label: string;
  lines: { entry: ActivityEntry; sentence: ActivitySentence }[];
}

/** Activity page (owners only): who did what in the dashboard, newest first, grouped by day. */
@Component({
  imports: [DatePipe, Button, ChipGroup, EmptyState, IconDirective],
  selector: 'app-dashboard-activity-page',
  templateUrl: './dashboard-activity-page.html',
})
export class DashboardActivityPage {
  private readonly activity = inject(ActivityService);
  private readonly locale = inject(LOCALE_ID);
  private readonly users = inject(UserService).users;
  private readonly listTop = viewChild<ElementRef<HTMLElement>>('listTop');

  protected readonly entries = this.activity.entries;
  protected readonly kinds = ACTIVITY_KINDS;
  protected readonly reasons = REJECTION_REASONS;
  /** Everyone who has an account, for the "Who" filter (deactivated ones too: their past stays). */
  protected readonly people = computed(() => (this.users.hasValue() ? this.users.value() : []));

  protected readonly kind = signal<ActivityKind>('all');
  protected readonly userId = signal('');
  /** Days as the date inputs give them (yyyy-mm-dd, in the person's time zone). */
  protected readonly fromDay = signal('');
  protected readonly toDay = signal('');
  /** Whether any filter is in use, to offer "Clear filters". */
  protected readonly filtered = computed(() => {
    const kindChosen = this.kind() !== 'all';
    const personChosen = this.userId() !== '';
    const datesChosen = this.fromDay() !== '' || this.toDay() !== '';
    return kindChosen || personChosen || datesChosen;
  });

  /** The page the API answered, or an empty one while loading or after an error. */
  protected readonly page = computed(() => (this.entries.hasValue() ? this.entries.value() : null));

  /** The page's lines grouped by the day they happened, in the person's time zone. */
  protected readonly days = computed<ActivityDay[]>(() => {
    const page = this.page();
    if (!page) {
      return [];
    }

    const days: ActivityDay[] = [];
    // The lines come newest first, so all the lines of one day come one after another
    let currentDay: ActivityDay | null = null;
    for (const entry of page.content) {
      const key = formatDate(entry.occurredAt, 'yyyy-MM-dd', this.locale);
      if (currentDay === null || currentDay.key !== key) {
        currentDay = { key: key, label: this.dayLabel(key), lines: [] };
        days.push(currentDay);
      }
      currentDay.lines.push({ entry: entry, sentence: describeActivity(entry) });
    }
    return days;
  });

  constructor() {
    // The service outlives the page: start every visit from the first page, without filters
    this.activity.setFilters({});
    reloadOnReturn(this.entries, this.users);
  }

  protected setKind(kind: ActivityKind): void {
    this.kind.set(kind);
    this.apply();
  }

  /** The "Who" select: keeps the chosen person, then asks for the matching lines. */
  protected setUser(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.userId.set(select.value);
    this.apply();
  }

  protected setFromDay(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.fromDay.set(input.value);
    this.apply();
  }

  protected setToDay(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.toDay.set(input.value);
    this.apply();
  }

  protected clearFilters(): void {
    this.kind.set('all');
    this.userId.set('');
    this.fromDay.set('');
    this.toDay.set('');
    this.apply();
  }

  /** Shows another page and takes the view back to the top of the list. */
  protected goToPage(page: number): void {
    this.activity.setPage(page);
    // ?.(): jsdom (the tests) has no scrollIntoView
    this.listTop()?.nativeElement.scrollIntoView?.({ block: 'start' });
  }

  /** Sends the page's filters to the service, which loads the matching lines. */
  private apply(): void {
    // The chip's own filter: an action ("Refused sign-ins") or a target type ("Users")
    const chip = ACTIVITY_KINDS.find((option) => option.value === this.kind());
    const filters: ActivityFilters = {
      action: chip?.filter.action,
      targetType: chip?.filter.targetType,
    };

    if (this.userId() !== '') {
      filters.userId = this.userId();
    }
    if (this.fromDay() !== '') {
      filters.from = this.startOf(this.fromDay(), 0);
    }
    if (this.toDay() !== '') {
      // "To 7 Dec" includes the whole of the 7th: the API's `to` is exclusive, so send the 8th
      filters.to = this.startOf(this.toDay(), 1);
    }
    this.activity.setFilters(filters);
  }

  /**
   * Midnight of a yyyy-mm-dd day (plus `addDays`) in the person's time zone, as an ISO instant.
   * E.g. "2026-12-07" in Lisbon in winter gives "2026-12-07T00:00:00.000Z".
   */
  private startOf(day: string, addDays: number): string {
    const parts = day.split('-');
    const year = Number(parts[0]);
    const monthIndex = Number(parts[1]) - 1; // Date counts months from 0 (January)
    const dayOfMonth = Number(parts[2]) + addDays; // Date moves to the next month if it overflows
    return new Date(year, monthIndex, dayOfMonth).toISOString();
  }

  // TODO: i18n
  private dayLabel(key: string): string {
    const today = formatDate(Date.now(), 'yyyy-MM-dd', this.locale);
    const yesterday = formatDate(Date.now() - 86_400_000, 'yyyy-MM-dd', this.locale);
    if (key === today) {
      return 'Today';
    }
    if (key === yesterday) {
      return 'Yesterday';
    }
    return formatDate(key, 'EEEE d MMMM y', this.locale);
  }
}
