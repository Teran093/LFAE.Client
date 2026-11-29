import { Component, input } from '@angular/core';
import { AppIconName, IconDirective } from '../../directives/icon.directive';

/** What a list shows when it has nothing in it. Projected content (e.g. buttons) goes below. */
@Component({
  imports: [IconDirective],
  selector: 'app-empty-state',
  templateUrl: './empty-state.html',
  host: { class: 'block' },
})
export class EmptyState {
  /** Shown as an `<h2>`: place it where a section heading would go. */
  public heading = input.required<string>();
  public text = input<string>();
  public icon = input<AppIconName>('phosphorCalendarBlank');
}
