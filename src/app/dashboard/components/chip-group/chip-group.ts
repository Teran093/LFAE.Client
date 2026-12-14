import { Component, input, model } from '@angular/core';

/** One chip: the value it selects, its text and, optionally, how many items it would show. */
export interface ChipOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

/**
 * A row of filter chips where exactly one is pressed (`aria-pressed`), e.g. "Everyone",
 * "Owners 2". Bind the pressed one with `[(value)]`, or `[value]` plus `(valueChange)`.
 */
@Component({
  selector: 'app-chip-group',
  templateUrl: './chip-group.html',
  host: { class: 'block' },
})
export class ChipGroup<T extends string> {
  public readonly options = input.required<ChipOption<T>[]>();
  /** What the group is for, read by screen readers ("Show"). */
  public readonly label = input.required<string>();
  public readonly value = model.required<T>();
}
