import { DatePipe } from '@angular/common';
import { HttpResourceRef } from '@angular/common/http';
import { Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { NotificationService } from '../../../core/services/notification.service';
import { Button } from '../../../shared/components/button/button';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { daysUntil } from '../../../shared/utils/dates';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

/** From this many days left, the count stands out. */
const SOON_DAYS = 7;

/** What everything in a trash has. */
export interface TrashedItem {
  id: string;
  /** ISO instant. */
  deletedAt: string;
  /** Who moved it there. */
  deletedByName: string | null;
  /** ISO instant: from then on, the weekly clean-up deletes it for good. */
  purgeAt: string;
}

/** What changes between one trash and another. The texts are whole sentences, to translate them. */
export interface TrashConfig<T extends TrashedItem> {
  list: HttpResourceRef<T[]>;
  restore: (id: string) => Observable<void>;
  deleteForGood: (id: string) => Observable<void>;
  nameOf: (item: T) => string;
  /** The line under the name. */
  detailOf: (item: T) => string;
  backLink: string;
  backLabel: string;
  intro: string;
  emptyText: string;
  /** In the confirmation, what goes with it. */
  deleteWarning: string;
  restoredMessage: (name: string) => string;
  /** Why the API refused to restore it; null for the general message. */
  restoreProblem?: (code: string, name: string) => string | null;
}

/** A whole trash page, for owners: restore what is in it or delete it for good. */
@Component({
  imports: [Button, ConfirmDialog, DatePipe, EmptyState, IconDirective, RouterLink],
  selector: 'app-trash-view',
  templateUrl: './trash-view.html',
  host: { class: 'block' },
})
export class TrashView<T extends TrashedItem> {
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly notifications = inject(NotificationService);

  public readonly config = input.required<TrashConfig<T>>();

  /**
   * Already out of the trash: hidden at once, without waiting for the list to load again. It holds
   * the objects, not their ids: a new list brings new objects, so one that comes back shows.
   */
  private readonly gone = signal<readonly T[]>([]);

  /** What is in the trash with its days left, or nothing while loading or after an error. */
  protected readonly rows = computed(() => {
    const { list, nameOf, detailOf } = this.config();
    return (list.hasValue() ? list.value() : [])
      .filter((item) => !this.gone().includes(item))
      .map((item) => {
        const daysLeft = daysUntil(item.purgeAt);
        return {
          item,
          name: nameOf(item),
          detail: detailOf(item),
          timeLeft: this.describeTimeLeft(daysLeft),
          isSoon: daysLeft <= SOON_DAYS,
        };
      });
  });

  /** Why something couldn't be restored, or that someone else took it out first. */
  protected readonly error = signal<string | null>(null);
  protected readonly restoringId = signal<string | null>(null);

  protected readonly deleting = signal<T | null>(null);
  // TODO: i18n
  protected readonly deleteHeading = computed(() => {
    const item = this.deleting();
    return `Delete ${item ? this.config().nameOf(item) : 'this'} for good?`;
  });
  protected readonly isDeleting = signal(false);
  protected readonly deleteError = signal<string | null>(null);

  protected async restore(item: T): Promise<void> {
    if (this.restoringId()) {
      return;
    }
    const { restore, nameOf, restoredMessage, restoreProblem } = this.config();
    const name = nameOf(item);
    this.restoringId.set(item.id);
    this.error.set(null);
    try {
      await firstValueFrom(restore(item.id), { defaultValue: undefined });
      this.remove(item);
      this.notifications.success(restoredMessage(name));
    } catch (error) {
      const code = this.handledCode(error);
      if (code === 'RESOURCE_NOT_FOUND') {
        this.onGone(item);
      } else {
        this.error.set(
          (code && restoreProblem?.(code, name)) ??
            // TODO: i18n
            `${name} couldn't be restored. Check your connection and try again.`,
        );
      }
    } finally {
      this.restoringId.set(null);
    }
  }

  protected askToDelete(item: T): void {
    this.deleting.set(item);
    this.deleteError.set(null);
    this.confirmDialog().open();
  }

  protected async deleteForGood(): Promise<void> {
    const item = this.deleting();
    if (!item) {
      return;
    }
    const { deleteForGood, nameOf } = this.config();
    this.isDeleting.set(true);
    this.deleteError.set(null);
    this.error.set(null);
    try {
      await firstValueFrom(deleteForGood(item.id), { defaultValue: undefined });
      this.confirmDialog().close();
      this.remove(item);
      this.notifications.success(`${nameOf(item)} was deleted for good.`); // TODO: i18n
    } catch (error) {
      if (this.handledCode(error) === 'RESOURCE_NOT_FOUND') {
        this.confirmDialog().close();
        this.onGone(item);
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
    // The clean-up runs once a week, so something can outstay its 90 days
    if (days === 0) {
      return 'Deleted at the next clean-up';
    }
    return days === 1 ? '1 day left' : `${days} days left`;
  }

  private remove(item: T): void {
    this.gone.update((items) => [...items, item]);
    // The pressed button goes with its row, so the keyboard focus needs another place
    this.title().nativeElement.focus();
  }

  /** Someone else restored it or deleted it for good while this page was open. */
  private onGone(item: T): void {
    const { nameOf, list } = this.config();
    this.remove(item);
    // TODO: i18n
    this.error.set(
      `${nameOf(item)} was no longer in the trash: someone else had restored it or deleted it for good.`,
    );
    list.reload();
  }

  /** The API's code. The page shows the error, so the global handler must not notify again. */
  private handledCode(error: unknown): string | null {
    if (!(error instanceof AppError)) {
      return null;
    }
    error.markAsHandled();
    return error.code;
  }
}
