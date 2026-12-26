import { DatePipe } from '@angular/common';
import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { TrashedChurch } from '../../../core/models/dashboard-church';
import { ChurchTrashService } from '../../../core/services/church-trash.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Button } from '../../../shared/components/button/button';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { daysUntil } from '../../../shared/utils/dates';
import { reloadOnReturn } from '../../../shared/utils/reload-on-return';
import { ConfirmDialog } from '../../components/confirm-dialog/confirm-dialog';

/** From this many days left, the count stands out. */
const SOON_DAYS = 7;

/** The churches in the trash, for owners: restore them or delete them for good. */
@Component({
  imports: [Button, ConfirmDialog, DatePipe, EmptyState, IconDirective, RouterLink],
  selector: 'app-dashboard-churches-trash-page',
  templateUrl: './dashboard-churches-trash-page.html',
})
export class DashboardChurchesTrashPage {
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly trash = inject(ChurchTrashService);
  private readonly notifications = inject(NotificationService);

  protected readonly churches = this.trash.churches;

  /**
   * Already out of the trash: hidden at once, without waiting for the list to load again. It holds
   * the objects, not their ids: a new list brings new objects, so a church that comes back shows.
   */
  private readonly gone = signal<readonly TrashedChurch[]>([]);

  /** The churches with their days left, or none while loading or after an error. */
  protected readonly list = computed(() => {
    const churches = this.churches.hasValue() ? this.churches.value() : [];
    return churches
      .filter((church) => !this.gone().includes(church))
      .map((church) => {
        const daysLeft = daysUntil(church.purgeAt);
        return { church, timeLeft: this.describeTimeLeft(daysLeft), isSoon: daysLeft <= SOON_DAYS };
      });
  });

  /** Why a church couldn't be restored, or that someone else took it out first. */
  protected readonly error = signal<string | null>(null);
  protected readonly restoringId = signal<string | null>(null);

  protected readonly deleting = signal<TrashedChurch | null>(null);
  protected readonly isDeleting = signal(false);
  protected readonly deleteError = signal<string | null>(null);

  constructor() {
    // The service keeps its list while the app is open, so another page or person may have changed
    // it. This does nothing the first time, while the list is still loading.
    this.churches.reload();
    reloadOnReturn(this.churches);
  }

  protected async restore(church: TrashedChurch): Promise<void> {
    if (this.restoringId()) {
      return;
    }
    this.restoringId.set(church.id);
    this.error.set(null);
    try {
      await firstValueFrom(this.trash.restore(church.id), { defaultValue: undefined });
      this.remove(church);
      this.notifications.success(`${church.name} is back on the website.`); // TODO: i18n
    } catch (error) {
      if (this.isGone(error)) {
        this.onGone(church);
      } else {
        // TODO: i18n
        this.error.set(`${church.name} couldn't be restored. Check your connection and try again.`);
      }
    } finally {
      this.restoringId.set(null);
    }
  }

  protected askToDelete(church: TrashedChurch): void {
    this.deleting.set(church);
    this.deleteError.set(null);
    this.confirmDialog().open();
  }

  protected async deleteForGood(): Promise<void> {
    const church = this.deleting();
    if (!church) {
      return;
    }
    this.isDeleting.set(true);
    this.deleteError.set(null);
    this.error.set(null);
    try {
      await firstValueFrom(this.trash.deleteForGood(church.id), { defaultValue: undefined });
      this.confirmDialog().close();
      this.remove(church);
      this.notifications.success(`${church.name} was deleted for good.`); // TODO: i18n
    } catch (error) {
      if (this.isGone(error)) {
        this.confirmDialog().close();
        this.onGone(church);
      } else {
        // TODO: i18n
        this.deleteError.set("That didn't work. Check your connection and try again.");
      }
    } finally {
      this.isDeleting.set(false);
    }
  }

  // TODO: i18n
  private describeTimeLeft(days: number): string {
    // The clean-up runs once a week, so a church can outstay its 90 days
    if (days === 0) {
      return 'Deleted at the next clean-up';
    }
    return days === 1 ? '1 day left' : `${days} days left`;
  }

  private remove(church: TrashedChurch): void {
    this.gone.update((churches) => [...churches, church]);
    // The pressed button goes with its church, so the keyboard focus needs another place
    this.title().nativeElement.focus();
  }

  /** Someone else restored it or deleted it for good while this page was open. */
  private onGone(church: TrashedChurch): void {
    this.remove(church);
    // TODO: i18n
    this.error.set(
      `${church.name} was no longer in the trash: someone else had restored it or deleted it for good.`,
    );
    this.churches.reload();
  }

  /** Also marks the error as handled: the page shows it, so the global handler must not. */
  private isGone(error: unknown): boolean {
    if (!(error instanceof AppError)) {
      return false;
    }
    error.markAsHandled();
    return error.code === 'RESOURCE_NOT_FOUND';
  }
}
