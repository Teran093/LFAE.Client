import { CdkTrapFocus } from '@angular/cdk/a11y';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { Component, ElementRef, input, model, output, signal, viewChild } from '@angular/core';
import { FormValueControl, transformedValue } from '@angular/forms/signals';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { dayText, parseDay } from '../../../shared/utils/calendar';
import { Calendar } from '../calendar/calendar';

/**
 * Day as YYYY-MM-DD ("" is none), typed by hand or chosen in a calendar. Bind it to a Signal Forms
 * field, which also gets the error of a text that isn't a day, and give it a `<label>` whose `for`
 * is `inputId`. The browser's own calendar can't be styled, so this replaces `type="date"`.
 */
@Component({
  imports: [Calendar, CdkConnectedOverlay, CdkOverlayOrigin, CdkTrapFocus, IconDirective],
  selector: 'app-date-field',
  templateUrl: './date-field.html',
  host: { class: 'block' },
})
export class DateField implements FormValueControl<string> {
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly opener = viewChild.required<ElementRef<HTMLButtonElement>>('opener');

  public readonly inputId = input.required<string>();
  /**
   * First and last day the calendar offers ("" is no limit). A day outside them can still be
   * typed: the form checks it, with its own message.
   */
  public readonly earliest = input('');
  public readonly latest = input('');
  /** Id of the text that describes the field, e.g. its error. */
  public readonly describedBy = input<string | null>(null);
  // Set by [formField]
  public readonly invalid = input(false);
  public readonly touched = input(false);
  public readonly required = input(false);
  public readonly value = model('');
  /** Tells [formField] that the user has left the field. */
  public readonly touch = output<void>();

  protected readonly isOpen = signal(false);
  /** The text in the box: the day, or what couldn't be read, for the person to correct. */
  protected readonly text = transformedValue<string, string>(this.value, {
    parse: (text) => {
      const day = parseDay(text);
      if (text && !day) {
        // TODO: i18n
        return { error: { kind: 'day', message: 'Enter a day like 25/12/2026.' } };
      }
      return { value: day ?? '' };
    },
    format: dayText,
  });

  /** Also called by Signal Forms to focus the field. */
  public focus(): void {
    this.input().nativeElement.focus();
  }

  /** Reads what was typed on Enter or on leaving the box, not halfway through a year. */
  protected onChange(): void {
    const box = this.input().nativeElement;
    const typed = box.value.trim();
    const day = parseDay(typed);
    this.text.set(day ? dayText(day) : typed);
    // By hand: "1/2/27" may be the day already there, and then the binding sees no change
    box.value = this.text();
  }

  protected pick(day: string): void {
    this.text.set(dayText(day));
    this.close();
  }

  /** Esc closes the calendar only: cancelled, so the dialog around it stays open. */
  protected onEscape(event: Event): void {
    event.preventDefault();
    this.close();
  }

  private close(): void {
    this.isOpen.set(false);
    this.opener().nativeElement.focus();
  }
}
