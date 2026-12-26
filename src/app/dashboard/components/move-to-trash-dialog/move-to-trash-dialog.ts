import { Component, inject, output, signal, viewChild } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

/** What the dialog needs to know about a church. */
interface ChurchToMove {
  id: string;
  name: string;
}

/** Asks before moving a church to the trash, moves it and says so in a toast. */
@Component({
  imports: [ConfirmDialog],
  selector: 'app-move-to-trash-dialog',
  templateUrl: './move-to-trash-dialog.html',
  // Out of the page's flow, like the dialog inside
  host: { class: 'absolute' },
})
export class MoveToTrashDialog {
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly churchService = inject(DashboardChurchService);
  private readonly notifications = inject(NotificationService);

  /** The id of a church that is no longer on the website. */
  public readonly moved = output<string>();

  protected readonly church = signal<ChurchToMove | null>(null);
  protected readonly isMoving = signal(false);
  protected readonly error = signal<string | null>(null);

  public open(church: ChurchToMove): void {
    this.church.set({ id: church.id, name: church.name });
    this.error.set(null);
    this.confirmDialog().open();
  }

  /** On failure the confirmation stays open with the reason. */
  protected async move(): Promise<void> {
    const church = this.church();
    if (!church) {
      return;
    }
    this.isMoving.set(true);
    this.error.set(null);
    // TODO: i18n (messages)
    try {
      await firstValueFrom(this.churchService.moveToTrash(church.id), { defaultValue: undefined });
      this.notifications.success(`${church.name} was moved to the trash.`);
      this.finish(church);
    } catch (error) {
      if (error instanceof AppError) {
        // Shown here: the global handler must not notify again
        error.markAsHandled();
        if (error.code === 'RESOURCE_NOT_FOUND') {
          this.notifications.info(`Someone else had already removed ${church.name}.`);
          this.churchService.churches.reload();
          this.finish(church);
          return;
        }
      }
      this.error.set("That didn't work. Check your connection and try again.");
    } finally {
      this.isMoving.set(false);
    }
  }

  private finish(church: ChurchToMove): void {
    this.confirmDialog().close();
    this.moved.emit(church.id);
  }
}
