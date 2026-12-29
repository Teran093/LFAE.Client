import { Component, input, output } from '@angular/core';
import { Button } from '../../../shared/components/button/button';

/** Says whether an event is on the website, with the button to change it. The page does the work. */
@Component({
  imports: [Button],
  selector: 'app-event-publishing',
  templateUrl: './event-publishing.html',
  host: { class: 'block' },
})
export class EventPublishing {
  public readonly published = input.required<boolean>();
  /** Its last day has passed: published or not, the website doesn't show it. */
  public readonly isOver = input.required<boolean>();
  /** While it is being changed: the button waits. */
  public readonly busy = input(false);
  /** What the person wants: true to publish it. */
  public readonly wanted = output<boolean>();

  protected change(): void {
    if (!this.busy()) {
      this.wanted.emit(!this.published());
    }
  }
}
