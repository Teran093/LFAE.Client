import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { Component, computed, input, model } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { ComboboxBase } from '../../../shared/bases/combobox-base';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { searchText } from '../../../shared/utils/search-text';

/** One choice of a Combobox. */
export interface ComboboxOption {
  value: string;
  label: string;
  /** Other texts that find it, e.g. its code or its name in another language. */
  keywords?: string[];
}

/**
 * Select with search, for lists too long to scroll. Bind it to a Signal Forms field or to
 * `[(value)]` ("" means nothing chosen), and give it a `<label>` whose `for` is `inputId`.
 * The list floats over the page. appOverlay can't open it: it turns its host into a button, and
 * its panel goes at the end of <body>, which a modal <dialog> blocks.
 */
@Component({
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, IconDirective],
  selector: 'app-combobox',
  templateUrl: './combobox.html',
  host: { class: 'block' },
})
export class Combobox extends ComboboxBase<ComboboxOption> implements FormValueControl<string> {
  public readonly options = input.required<ComboboxOption[]>();
  public readonly placeholder = input('');
  public readonly value = model('');

  protected readonly text = computed(() => this.query() ?? this.chosen()?.label ?? '');

  protected readonly results = computed(() => {
    const query = searchText(this.query() ?? '');
    if (!query) {
      return this.options();
    }
    const first: ComboboxOption[] = [];
    const rest: ComboboxOption[] = [];
    for (const option of this.options()) {
      const label = searchText(option.label);
      if (label.startsWith(query)) {
        first.push(option);
      } else if (
        label.includes(query) ||
        option.keywords?.some((keyword) => searchText(keyword).startsWith(query))
      ) {
        rest.push(option);
      }
    }
    return [...first, ...rest];
  });

  private readonly chosen = computed(() => this.options().find((option) => this.isChosen(option)));

  /** Leaving the field: a full name typed by hand counts as chosen; anything else is dropped. */
  protected onBlur(): void {
    const query = searchText(this.query() ?? '');
    const typed = this.options().find((option) => searchText(option.label) === query);
    if (typed) {
      this.choose(typed);
    } else {
      this.closeList();
    }
    this.touch.emit();
  }

  protected choose(option: ComboboxOption): void {
    this.value.set(option.value);
    this.closeList();
  }

  protected isChosen(option: ComboboxOption): boolean {
    return option.value === this.value();
  }
}
