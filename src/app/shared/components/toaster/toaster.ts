import { Component, computed, inject } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';
import { Toast } from '../toast/toast';

/**
 * Where NotificationService's messages appear: bottom right (full width on phones). Place it
 * once in a layout. Messages about a form inside a modal <dialog> belong in the dialog: the
 * page behind a modal is inert, so a toast there couldn't be closed.
 */
@Component({
  imports: [Toast],
  selector: 'app-toaster',
  templateUrl: './toaster.html',
})
export class Toaster {
  protected readonly notifications = inject(NotificationService);

  protected readonly errors = computed(() =>
    this.notifications.toasts().filter((toast) => toast.kind === 'error'),
  );
  /** Successes and notes: they can wait for a pause to be read out. */
  protected readonly others = computed(() =>
    this.notifications.toasts().filter((toast) => toast.kind !== 'error'),
  );
}
