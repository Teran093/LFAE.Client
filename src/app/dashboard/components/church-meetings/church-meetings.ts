import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  viewChild,
} from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MeetingTypeSummary } from '../../../core/models/meeting-type';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { WEEKDAY_NAMES } from '../../../shared/utils/churches';
import { ChurchMeetingModel } from '../church-form/church-form-model';

/** Every quarter of an hour from 06:00 to 05:45, so the usual times come first. */
const TIMES = Array.from({ length: 24 * 4 }, (_, i) => {
  const hour = (6 + Math.floor(i / 4)) % 24;
  return `${String(hour).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`;
});

/** The weekly meetings, inside the church form: it edits the form's own list of fields. */
@Component({
  imports: [Button, FormField, IconDirective],
  selector: 'app-church-meetings',
  templateUrl: './church-meetings.html',
  host: { class: 'block' },
})
export class ChurchMeetings {
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  public readonly meetings = input.required<FieldTree<ChurchMeetingModel[]>>();
  public readonly types = input.required<MeetingTypeSummary[]>();
  /** The person wants a type that isn't in the list. */
  public readonly typeWanted = output<void>();

  protected readonly weekdays = Object.entries(WEEKDAY_NAMES).map(([value, label]) => ({
    value,
    label,
  }));

  /** The times to choose from, with the meeting's own one if it isn't a quarter (like 19:10). */
  protected timesFor(current: string): string[] {
    return !current || TIMES.includes(current) ? TIMES : [current, ...TIMES];
  }

  /** Adds an empty meeting at the end and goes to it. */
  protected add(): void {
    this.meetings()().value.update((meetings) => [
      ...meetings,
      { meetingTypeId: '', weekday: '', startTime: '' },
    ]);
    // The new fields only exist after the next render
    afterNextRender(
      () => {
        const rows = this.host.nativeElement.querySelectorAll('[data-meeting]');
        rows[rows.length - 1]?.querySelector('select')?.focus();
      },
      { injector: this.injector },
    );
  }

  protected remove(index: number): void {
    this.meetings()().value.update((meetings) => meetings.filter((_, i) => i !== index));
    // The pressed button is gone, so the keyboard focus needs another place
    this.title().nativeElement.focus();
  }
}
