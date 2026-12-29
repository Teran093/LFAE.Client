import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { addDays, addMonths, clampDay, weeksOf } from '../../../shared/utils/calendar';
import { todayIso } from '../../../shared/utils/dates';

/** One day of the grid. */
interface CalendarDay {
  iso: string;
  number: number;
  /** Its full name for screen readers: "Wednesday 16 December 2026". */
  label: string;
  isOff: boolean;
}

// TODO: i18n
const TITLE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const LABEL_FORMAT = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' });

/**
 * A month to choose a day from (YYYY-MM-DD). It takes the focus when it appears; the arrows, Home,
 * End, Page Up and Page Down move between days. Used by DateField.
 */
@Component({
  imports: [IconDirective],
  selector: 'app-calendar',
  templateUrl: './calendar.html',
  host: { class: 'block' },
})
export class Calendar {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** The chosen day, or "". */
  public readonly value = input('');
  /** First and last day that can be chosen; "" is no limit. */
  public readonly earliest = input('');
  public readonly latest = input('');
  public readonly picked = output<string>();

  protected readonly today = todayIso();
  // TODO: i18n
  protected readonly weekdays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];

  /** The one day that Tab reaches; its month is the one on screen. */
  protected readonly current = linkedSignal(() => this.clamp(this.value() || this.today));
  protected readonly title = computed(() => TITLE_FORMAT.format(new Date(this.current())));
  protected readonly hasEarlier = computed(
    () => !this.earliest() || this.month() > this.earliest().slice(0, 7),
  );
  protected readonly hasLater = computed(
    () => !this.latest() || this.month() < this.latest().slice(0, 7),
  );
  protected readonly weeks = computed(() =>
    weeksOf(this.month()).map((week) => week.map((iso) => (iso ? this.toDay(iso) : null))),
  );

  private readonly month = computed(() => this.current().slice(0, 7));

  constructor() {
    this.focusCurrent();
  }

  /** The buttons for the month (1) and the year (12). At a limit they do nothing. */
  protected turn(months: number): void {
    if (months > 0 ? this.hasLater() : this.hasEarlier()) {
      this.current.set(this.clamp(addMonths(this.current(), months)));
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      // The focus follows the arrows one render later: typed fast, the click would be on the day before
      event.preventDefault();
      this.picked.emit(this.current());
      return;
    }
    const day = this.dayFor(event);
    if (day) {
      // Otherwise the page scrolls too
      event.preventDefault();
      this.current.set(this.clamp(day));
      this.focusCurrent();
    }
  }

  /** The day a key goes to, or null for the other keys. */
  private dayFor({ key, shiftKey }: KeyboardEvent): string | null {
    const day = this.current();
    const weekday = (new Date(day).getUTCDay() + 6) % 7;
    switch (key) {
      case 'ArrowLeft':
        return addDays(day, -1);
      case 'ArrowRight':
        return addDays(day, 1);
      case 'ArrowUp':
        return addDays(day, -7);
      case 'ArrowDown':
        return addDays(day, 7);
      case 'Home':
        return addDays(day, -weekday);
      case 'End':
        return addDays(day, 6 - weekday);
      case 'PageUp':
        return addMonths(day, shiftKey ? -12 : -1);
      case 'PageDown':
        return addMonths(day, shiftKey ? 12 : 1);
      default:
        return null;
    }
  }

  /** The day may be in a month that isn't drawn yet, so wait for the next render. */
  private focusCurrent(): void {
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector<HTMLElement>('td [tabindex="0"]')
          ?.focus({ preventScroll: true }),
      { injector: this.injector },
    );
  }

  private clamp(day: string): string {
    return clampDay(day, this.earliest(), this.latest());
  }

  private toDay(iso: string): CalendarDay {
    return {
      iso,
      number: Number(iso.slice(8)),
      label: LABEL_FORMAT.format(new Date(iso)).replace(',', ''),
      isOff: this.clamp(iso) !== iso,
    };
  }
}
