import { Component, computed, ErrorHandler, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '../../../shared/components/button/button';
import { EventAdminService } from '../../../core/services/event-admin.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AppError } from '../../../core/errors/app-error';
import { formatLocalDateTime, nowInTimeZone } from '../../../shared/utils/local-date-time';

/** Dashboard list of every event, with links to create, edit and delete them. */
@Component({
  imports: [RouterLink, Button],
  selector: 'app-events-page',
  styleUrl: './events-page.css',
  templateUrl: './events-page.html',
})
export class EventsPage {
  private readonly eventAdmin = inject(EventAdminService);
  private readonly notifier = inject(NotificationService);
  private readonly errorHandler = inject(ErrorHandler);

  protected readonly events = this.eventAdmin.events;

  protected readonly rows = computed(() =>
    (this.events.hasValue() ? this.events.value() : []).map((event) => ({
      ...event,
      date: formatLocalDateTime(event.startDate),
      // Past events stay here (they can be edited) but the public site hides them
      past: (event.endDate ?? event.startDate) < nowInTimeZone(event.timeZone),
    })),
  );

  /** Event whose row is asking "Delete this event?". */
  protected readonly confirmingId = signal<string | undefined>(undefined);
  protected readonly deletingId = signal<string | undefined>(undefined);
  protected readonly deleteError = signal<string | undefined>(undefined);

  protected askDelete(id: string): void {
    this.deleteError.set(undefined);
    this.confirmingId.set(id);
  }

  protected delete(id: string): void {
    this.deletingId.set(id);
    this.eventAdmin.delete(id).subscribe({
      next: () => {
        this.deletingId.set(undefined);
        this.confirmingId.set(undefined);
      },
      error: (error: unknown) => {
        this.deletingId.set(undefined);
        if (error instanceof AppError) {
          // Shown in the page, so the global handler must not notify it again
          this.deleteError.set(this.notifier.messageForCode(error.code, error.message));
          error.markAsHandled();
        } else {
          this.errorHandler.handleError(error);
        }
      },
    });
  }
}
