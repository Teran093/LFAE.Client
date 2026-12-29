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
import { TimeField } from '../time-field/time-field';

/** The weekly meetings, inside the church form: it edits the form's own list of fields. */
@Component({
  imports: [Button, FormField, IconDirective, TimeField],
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
