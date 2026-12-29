import {
  Component,
  computed,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
import { DashboardEventService } from '../../../core/services/dashboard-event.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

/** What the dialog needs to know about a church or an event. */
interface ItemToMove {
  id: string;
  name: string;
}

/** Asks before moving a church or an event to the trash, moves it and says so in a toast. */
@Component({
  imports: [ConfirmDialog],
  selector: 'app-move-to-trash-dialog',
  templateUrl: './move-to-trash-dialog.html',
  // Out of the page's flow, like the dialog inside
  host: { class: 'absolute' },
})
export class MoveToTrashDialog {
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  // The services load their lists as soon as they exist, so each is asked for only when needed
  private readonly injector = inject(Injector);
  private readonly notifications = inject(NotificationService);

  public readonly kind = input.required<'church' | 'event'>();
  /** The id of what is no longer on the website. */
  public readonly moved = output<string>();

  protected readonly item = signal<ItemToMove | null>(null);
  protected readonly isMoving = signal(false);
  private readonly problem = signal<'has-events' | 'failed' | null>(null);
  // TODO: i18n
  protected readonly error = computed(() => {
    switch (this.problem()) {
      case 'has-events': {
        const titles = this.eventsToCome();
        return `It has events that aren't over yet${titles ? `: ${titles}` : ''}. Change their place or move them to the trash first.`;
      }
      case 'failed':
        return "That didn't work. Check your connection and try again.";
      default:
        return null;
    }
  });

  public open(item: ItemToMove): void {
    this.item.set({ id: item.id, name: item.name });
    this.problem.set(null);
    this.confirmDialog().open();
  }

  /** On failure the confirmation stays open with the reason. */
  protected async move(): Promise<void> {
    const item = this.item();
    if (!item) {
      return;
    }
    this.isMoving.set(true);
    this.problem.set(null);
    // TODO: i18n (messages)
    try {
      await firstValueFrom(this.service().moveToTrash(item.id), { defaultValue: undefined });
      this.notifications.success(`${item.name} was moved to the trash.`);
      this.finish(item);
    } catch (error) {
      if (error instanceof AppError) {
        // Shown here: the global handler must not notify again
        error.markAsHandled();
        if (error.code === 'RESOURCE_NOT_FOUND') {
          this.notifications.info(`Someone else had already removed ${item.name}.`);
          this.reloadList();
          this.finish(item);
          return;
        }
        if (error.code === 'CHURCH_HAS_EVENTS') {
          // The list may be older than the event in the way
          this.injector.get(DashboardEventService).events.reload();
          this.problem.set('has-events');
          return;
        }
      }
      this.problem.set('failed');
    } finally {
      this.isMoving.set(false);
    }
  }

  /** The titles of the events that keep the church out of the trash; "" until they load. */
  private eventsToCome(): string {
    const { events } = this.injector.get(DashboardEventService);
    return (events.hasValue() ? events.value() : [])
      .filter((event) => event.churchId === this.item()?.id && !event.over)
      .map((event) => event.title)
      .join(', ');
  }

  private service(): DashboardChurchService | DashboardEventService {
    return this.kind() === 'church'
      ? this.injector.get(DashboardChurchService)
      : this.injector.get(DashboardEventService);
  }

  private reloadList(): void {
    const service = this.service();
    const list = 'churches' in service ? service.churches : service.events;
    list.reload();
  }

  private finish(item: ItemToMove): void {
    this.confirmDialog().close();
    this.moved.emit(item.id);
  }
}
