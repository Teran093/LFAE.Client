import { Component, ElementRef, input, output, viewChild } from '@angular/core';
import { Button } from '../../../shared/components/button/button';

/** Gives each dialog its own ids, as a page can hold several. */
let nextId = 0;

/**
 * Asks "are you sure?" before an action, in a native modal <dialog>. The message is the
 * projected content. It stays open while the action runs: the parent closes it when done.
 */
@Component({
  imports: [Button],
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.html',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class ConfirmDialog {
  public readonly heading = input.required<string>();
  public readonly confirmLabel = input.required<string>();
  public readonly cancelLabel = input('Cancel'); // TODO: i18n
  /** What the confirm button says while the action runs ("Deactivating…"). */
  public readonly busyLabel = input('Working…');
  /** Red confirm button, for actions that take access away. */
  public readonly danger = input(false);
  /** True while the action runs: the buttons wait and Esc doesn't close the dialog. */
  public readonly busy = input(false);
  /** Why the action failed, shown above the buttons. */
  public readonly error = input<string | null>(null);

  /** The person confirmed; the parent runs the action and then calls close(). */
  public readonly confirmed = output<void>();

  /** The dialog closed, whatever the reason: Cancel, Esc or close(). */
  public readonly closed = output<void>();

  protected readonly id = `confirm-${nextId++}`;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** Opens with the focus on Cancel (the first button), the safe choice. */
  public open(): void {
    this.dialog().nativeElement.showModal();
  }

  public close(): void {
    this.dialog().nativeElement.close();
  }

  /** Esc fires "cancel": ignore it while the action runs, so its result isn't lost. */
  protected onCancel(event: Event): void {
    if (this.busy()) {
      event.preventDefault();
    }
  }
}
