import { Component, ElementRef, signal, viewChild } from '@angular/core';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { DashboardSidebar } from '../dashboard-sidebar/dashboard-sidebar';

/**
 * The sidebar as a sheet from the left, for screens without room for the fixed one. A native modal
 * <dialog>: the browser keeps focus inside, closes it with Esc and returns focus afterwards.
 */
@Component({
  imports: [Button, IconDirective, DashboardSidebar],
  selector: 'app-dashboard-drawer',
  styleUrl: './dashboard-drawer.css',
  templateUrl: './dashboard-drawer.html',
  // Clicks bubble here from the dialog; the keyboard equivalent is Esc, which the browser handles
  host: { '(click)': 'closeOnBackdrop($event)' },
})
export class DashboardDrawer {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  public readonly isOpen = signal(false);

  /** Only called from a click, so it never runs on the server. */
  public open(): void {
    this.isOpen.set(true);
    this.dialog().nativeElement.showModal();
  }

  public close(): void {
    this.dialog().nativeElement.close();
  }

  /** A click on the dimmed area beside the sheet closes it. */
  protected closeOnBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
