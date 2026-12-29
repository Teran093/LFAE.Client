import { Component, ElementRef, inject, input, model, output } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';

/** One choice of a RadioGroup. */
export interface RadioOption<T extends string> {
  value: T;
  label: string;
  /** A line under the label, for choices that need explaining. */
  description?: string;
}

/** A question with a few answers, all in view. Bind it with `[formField]`. */
@Component({
  selector: 'app-radio-group',
  templateUrl: './radio-group.html',
  host: { class: 'block' },
})
export class RadioGroup<T extends string> implements FormValueControl<T> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Groups the radios for the browser: unique in the page. */
  public readonly groupName = input.required<string>();
  public readonly legend = input.required<string>();
  public readonly options = input.required<RadioOption<T>[]>();
  public readonly value = model.required<T>();
  /** Tells [formField] that the user has left the field. */
  public readonly touch = output<void>();

  /** Called by Signal Forms: the chosen option, or the first one. */
  public focus(): void {
    const radios = [...this.host.nativeElement.querySelectorAll('input')];
    (radios.find((radio) => radio.checked) ?? radios[0])?.focus();
  }
}
