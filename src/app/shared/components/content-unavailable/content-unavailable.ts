import { Component, inject, input, output, RESPONSE_INIT } from '@angular/core';
import { Button } from '../button/button';
import { ButtonLink } from '../button-link/button-link';
import { EmptyState } from '../empty-state/empty-state';

/** Shown instead of a page's content when the API doesn't answer. */
@Component({
  imports: [Button, ButtonLink, EmptyState],
  selector: 'app-content-unavailable',
  templateUrl: './content-unavailable.html',
  host: { class: 'block' },
})
export class ContentUnavailable {
  /** What can't be shown, e.g. "The churches can't be shown right now". */
  public readonly heading = input.required<string>();
  /** Offers to try again. Leave it off when there is nothing to ask (no backend). */
  public readonly canRetry = input(false);
  public readonly retrying = input(false);
  public readonly retry = output<void>();

  constructor() {
    // Only set during SSR: search engines keep the page they know and come back later
    const responseInit = inject(RESPONSE_INIT, { optional: true });
    if (responseInit) {
      responseInit.status = 503;
    }
  }

  protected onRetry(): void {
    if (!this.retrying()) {
      this.retry.emit();
    }
  }
}
