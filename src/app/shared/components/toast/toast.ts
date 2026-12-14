import { afterNextRender, Component, DestroyRef, inject, input, output } from '@angular/core';
import { Toast as ToastMessage } from '../../../core/services/notification.service';
import { IconDirective } from '../../directives/icon.directive';

/** How long a success stays on screen, while nobody hovers or focuses it. */
const SUCCESS_MS = 6000;

/** One message of `app-toaster`. A success closes itself; an error waits for its close button. */
@Component({
  imports: [IconDirective],
  selector: 'app-toast',
  templateUrl: './toast.html',
  host: {
    class: 'block',
    // Paused while the pointer or the focus is on it, so there is time to read it (WCAG 2.2.1)
    '(mouseenter)': 'hovered = true; stopTimer()',
    '(mouseleave)': 'hovered = false; startTimer()',
    '(focusin)': 'focused = true; stopTimer()',
    '(focusout)': 'focused = false; startTimer()',
  },
})
export class Toast {
  public readonly toast = input.required<ToastMessage>();
  public readonly dismissed = output<void>();

  protected hovered = false;
  protected focused = false;
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    // Browser only: a timer on the server would only delay the render
    afterNextRender(() => this.startTimer());
    inject(DestroyRef).onDestroy(() => this.stopTimer());
  }

  protected startTimer(): void {
    if (this.toast().kind !== 'success' || this.hovered || this.focused) {
      return;
    }
    this.stopTimer();
    this.timer = setTimeout(() => this.dismissed.emit(), SUCCESS_MS);
  }

  protected stopTimer(): void {
    clearTimeout(this.timer);
  }
}
