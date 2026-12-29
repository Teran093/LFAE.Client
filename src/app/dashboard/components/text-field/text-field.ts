import { Component, ElementRef, input, model, output, viewChild } from '@angular/core';
import { FormValueControl, ValidationError } from '@angular/forms/signals';
import { FieldMessage } from '../field-message/field-message';

/** A text box with its label, hint and error. Bind it with `[formField]`. */
@Component({
  imports: [FieldMessage],
  selector: 'app-text-field',
  templateUrl: './text-field.html',
  host: { class: 'flex min-w-0 flex-col gap-2' },
})
export class TextField implements FormValueControl<string> {
  private readonly box =
    viewChild.required<ElementRef<HTMLInputElement | HTMLTextAreaElement>>('box');

  public readonly inputId = input.required<string>();
  public readonly label = input.required<string>();
  /** Goes on after the label for screen readers only, when the page already shows it: "in English". */
  public readonly labelContext = input('');
  public readonly hint = input('');
  /** More than one: a box with several lines. */
  public readonly rows = input(1);
  /** The language of what is typed, when it isn't the page's: "pt". */
  public readonly lang = input<string | null>(null);
  /** An address or a code: no capital letters and no spelling marks. */
  public readonly code = input(false);
  // Set by [formField]
  public readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  public readonly invalid = input(false);
  public readonly touched = input(false);
  public readonly required = input(false);
  public readonly value = model('');
  /** Tells [formField] that the user has left the field. */
  public readonly touch = output<void>();

  /** Also called by Signal Forms to focus the field. */
  public focus(): void {
    this.box().nativeElement.focus();
  }

  protected onInput(event: Event): void {
    this.value.set((event.target as HTMLInputElement | HTMLTextAreaElement).value);
  }
}
