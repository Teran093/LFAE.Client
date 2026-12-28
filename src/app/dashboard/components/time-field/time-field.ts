import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { Component, computed, model } from '@angular/core';
import { FormValueControl, transformedValue } from '@angular/forms/signals';
import { ComboboxBase } from '../../../shared/bases/combobox-base';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { matchingTimes, parseTime, quartersWith } from '../../../shared/utils/times';

/**
 * Time of day as HH:mm ("" is none): choose a quarter of an hour from the list, or type any time.
 * Bind it to a Signal Forms field, which also gets the error of a text that isn't a time, and give
 * it a `<label>` whose `for` is `inputId`.
 */
@Component({
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, IconDirective],
  selector: 'app-time-field',
  templateUrl: './time-field.html',
  host: { class: 'block' },
})
export class TimeField extends ComboboxBase<string> implements FormValueControl<string> {
  public readonly value = model('');

  protected readonly text = computed(() => this.query() ?? this.kept());
  protected readonly results = computed(() => {
    const query = this.query()?.trim();
    return query ? matchingTimes(query) : quartersWith(this.value());
  });

  /** The text left in the box: the time, or what couldn't be read, for the person to correct. */
  private readonly kept = transformedValue<string, string>(this.value, {
    parse: (text) => {
      const time = parseTime(text);
      if (text && !time) {
        // TODO: i18n
        return { error: { kind: 'time', message: 'Enter a time like 19:30.' } };
      }
      return { value: time ?? '' };
    },
    format: (time) => time,
  });

  /** Leaving after typing takes the time marked in the list, as Enter does. */
  protected onBlur(): void {
    const query = this.query()?.trim();
    if (query !== undefined) {
      this.kept.set((query && this.active()) || query);
    }
    this.closeList();
    this.touch.emit();
  }

  protected choose(time: string): void {
    this.kept.set(time);
    this.closeList();
  }

  protected isChosen(time: string): boolean {
    return time === this.value();
  }
}
