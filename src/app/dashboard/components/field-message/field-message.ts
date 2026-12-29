import { Component, computed, input } from '@angular/core';
import { ValidationError } from '@angular/forms/signals';

/**
 * The line under a field: its error once the person has left it, otherwise its hint. Its id is
 * `<inputId>-error` or `<inputId>-hint`: point the field's `aria-describedby` at `messageId()`.
 */
@Component({
  selector: 'app-field-message',
  templateUrl: './field-message.html',
  // No box of its own: without a message, a flex parent must not add a gap for it
  host: { class: 'contents' },
})
export class FieldMessage {
  public readonly inputId = input.required<string>();
  public readonly hint = input('');
  public readonly touched = input(false);
  public readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);

  protected readonly error = computed(() => (this.touched() ? this.errors()[0] : undefined));
  /** The id of the text on screen; null when there is none. */
  public readonly messageId = computed(() => {
    if (this.error()) {
      return `${this.inputId()}-error`;
    }
    return this.hint() ? `${this.inputId()}-hint` : null;
  });
}
