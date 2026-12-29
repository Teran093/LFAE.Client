import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, required, submit, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { DashboardEvent, DashboardEventSummary } from '../../../core/models/dashboard-event';
import { DashboardEventService } from '../../../core/services/dashboard-event.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { addDays } from '../../../shared/utils/calendar';
import { DateField } from '../date-field/date-field';
import { FieldMessage } from '../field-message/field-message';

/** What the dialog needs to know about an event. */
type EventToDuplicate = Pick<DashboardEventSummary, 'id' | 'title' | 'startDate' | 'endDate'>;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Asks for the days of the copy of an event, in a native modal <dialog>, and adds it as a draft. */
@Component({
  imports: [Button, DateField, FieldMessage, FormField, IconDirective],
  selector: 'app-duplicate-event-dialog',
  templateUrl: './duplicate-event-dialog.html',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class DuplicateEventDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly eventService = inject(DashboardEventService);
  private readonly injector = inject(Injector);

  /** The new event, already added. */
  public readonly duplicated = output<DashboardEvent>();

  protected readonly event = signal<EventToDuplicate | null>(null);
  /** Why it couldn't be duplicated. */
  protected readonly error = signal<string | null>(null);

  private readonly model = signal({ startDate: '', endDate: '' });
  /** The last day suggested here: once the person changes it, it is theirs. */
  private suggestedEnd = '';

  // TODO: i18n (messages)
  protected readonly daysForm = form(this.model, (path) => {
    required(path.startDate, { message: 'Enter the day.' });
    validate(path.endDate, ({ value, valueOf }) =>
      value() && value() < valueOf(path.startDate)
        ? { kind: 'order', message: 'The last day comes before the first one.' }
        : undefined,
    );
  });

  public open(event: EventToDuplicate): void {
    this.event.set(event);
    this.error.set(null);
    this.suggestedEnd = '';
    this.daysForm().reset({ startDate: '', endDate: '' });
    this.dialog().nativeElement.showModal();
    // The browser would choose "Close"
    afterNextRender(() => this.daysForm.startDate().focusBoundControl(), {
      injector: this.injector,
    });
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  /** Esc fires "cancel": ignore it while the event is sent, so its result isn't lost. */
  protected onCancel(event: Event): void {
    if (this.daysForm().submitting()) {
      event.preventDefault();
    }
  }

  /**
   * Suggests a last day that makes the copy as long as the original. `startDate` comes from the field:
   * the form gets it a moment later.
   */
  protected onStartChange(startDate: string): void {
    const { endDate } = this.model();
    const original = this.event();
    if (!original?.endDate || !startDate || endDate !== this.suggestedEnd) {
      return;
    }
    const length = Date.parse(original.endDate) - Date.parse(original.startDate);
    this.suggestedEnd = addDays(startDate, length / MS_PER_DAY);
    this.daysForm.endDate().value.set(this.suggestedEnd);
  }

  protected async duplicate(submitted: Event): Promise<void> {
    submitted.preventDefault();
    const event = this.event();
    if (!event || this.daysForm().submitting()) {
      return;
    }
    this.error.set(null);
    await submit(this.daysForm, async () => {
      const { startDate, endDate } = this.model();
      try {
        const copy = await firstValueFrom(
          this.eventService.duplicate(event.id, { startDate, endDate: endDate || null }),
        );
        this.close();
        this.duplicated.emit(copy);
      } catch (error) {
        this.error.set(this.explain(error));
      }
    });
    this.daysForm().errorSummary()[0]?.fieldTree().focusBoundControl();
  }

  // TODO: i18n
  private explain(error: unknown): string {
    if (error instanceof AppError) {
      // Shown here: the global handler must not notify again
      error.markAsHandled();
      switch (error.code) {
        case 'EVENT_CHURCH_IN_TRASH':
          return 'Its church is in the trash. Ask an owner to restore it, or add a new event at another place.';
        case 'RESOURCE_NOT_FOUND':
          this.eventService.events.reload();
          return 'Someone has moved this event to the trash.';
      }
    }
    return "That didn't work. Check your connection and try again.";
  }
}
