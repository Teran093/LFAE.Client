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
  protected readonly filtered = computed(
    () => this.kind() !== 'all' || !!this.userId() || !!this.fromDay() || !!this.toDay(),
  );

  /** The page the API answered, or an empty one while loading or after an error. */
  protected readonly page = computed(() => (this.entries.hasValue() ? this.entries.value() : null));

  /** The page's lines grouped by the day they happened, in the person's time zone. */
  protected readonly days = computed<ActivityDay[]>(() => {
    const days: ActivityDay[] = [];
    for (const entry of this.page()?.content ?? []) {
      const key = formatDate(entry.occurredAt, 'yyyy-MM-dd', this.locale);
      if (days.at(-1)?.key !== key) {
        days.push({ key, label: this.dayLabel(key), lines: [] });
      }
      days.at(-1)!.lines.push({ entry, sentence: describeActivity(entry) });
    }
    return days;
  });

  constructor() {
    // The service outlives the page: start every visit from the first page, without filters
    this.activity.setFilters({});
  }

  protected setKind(kind: ActivityKind): void {
    this.kind.set(kind);
    this.apply();
  }

  /** For the select and date inputs: keeps the value, then asks for the matching lines. */
  protected setFromInput(target: 'userId' | 'fromDay' | 'toDay', event: Event): void {
    this[target].set((event.target as HTMLInputElement | HTMLSelectElement).value);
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

  private apply(): void {
    const filters: ActivityFilters = {
      ...ACTIVITY_KINDS.find((k) => k.value === this.kind())!.filter,
      userId: this.userId() || undefined,
      from: this.startOf(this.fromDay()),
      // "To 7 Dec" includes the whole of the 7th: the API's `to` is exclusive, so send the 8th
      to: this.startOf(this.toDay(), 1),
    };
    this.activity.setFilters(filters);
  }

  /** Midnight of a yyyy-mm-dd day (plus `addDays`) in the person's time zone, as an ISO instant. */
  private startOf(day: string, addDays = 0): string | undefined {
    if (!day) {
      return undefined;
    }
    const [year, month, date] = day.split('-').map(Number);
    return new Date(year, month - 1, date + addDays).toISOString();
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
