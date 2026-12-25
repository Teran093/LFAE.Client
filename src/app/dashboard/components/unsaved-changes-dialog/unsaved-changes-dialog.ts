import { Component, effect, inject, viewChild } from '@angular/core';
import { UnsavedChangesService } from '../../../core/services/unsaved-changes.service';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

/** Asks before leaving a page with unsaved changes. Once in the dashboard's layout is enough. */
@Component({
  imports: [ConfirmDialog],
  selector: 'app-unsaved-changes-dialog',
  templateUrl: './unsaved-changes-dialog.html',
  host: { '(window:beforeunload)': 'onCloseTab($event)' },
})
export class UnsavedChangesDialog {
  private readonly dialog = viewChild.required(ConfirmDialog);
  protected readonly unsavedChanges = inject(UnsavedChangesService);

  constructor() {
    effect(() => {
      if (this.unsavedChanges.isAsking()) {
        this.dialog().open();
      }
    });
  }

  protected leave(): void {
    this.unsavedChanges.answer(true);
    this.dialog().close();
  }

  /** Closing or reloading the tab: only the browser can ask here, with its own words. */
  protected onCloseTab(event: Event): void {
    if (this.unsavedChanges.hasChanges()) {
      event.preventDefault();
    }
  }
}
