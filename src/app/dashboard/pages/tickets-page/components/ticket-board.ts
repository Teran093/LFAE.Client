import { Component, computed, inject, input, output } from '@angular/core';
import { TicketI18nService } from '../../../../core/services/ticket-i18n.service';
import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import {
  Ticket,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TicketStatus,
} from '../../../../core/models/ticket';
import { TicketService } from '../../../../core/services/ticket.service';
import { TicketBadge } from './ticket-badge';

/** Kanban columns by status. Cards can be dragged between columns or opened to edit. */
@Component({
  imports: [CdkDropListGroup, CdkDropList, CdkDrag, TicketBadge],
  selector: 'app-ticket-board',
  template: `
    <div cdkDropListGroup class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      @for (column of columns(); track column.status) {
        <section class="rounded-xl bg-(--tk-col) p-3" [attr.aria-labelledby]="'col-' + $index">
          <h2
            [id]="'col-' + $index"
            class="mb-3 flex items-center justify-between px-1 text-lg font-display font-bold"
          >
            {{ t().statuses[column.status] }}
            <span class="tk-muted text-base font-sans font-medium">{{
              column.tickets.length
            }}</span>
          </h2>
          <ul
            cdkDropList
            [cdkDropListData]="column.status"
            (cdkDropListDropped)="dropped($event)"
            class="tk-drop-list flex min-h-24 list-none flex-col gap-2 p-0"
          >
            @for (ticket of column.tickets; track ticket.id) {
              <li cdkDrag [cdkDragData]="ticket" class="tk-card tk-panel">
                <button
                  type="button"
                  class="block w-full cursor-grab rounded-xl p-3 text-left active:cursor-grabbing"
                  (click)="opened.emit(ticket)"
                >
                  <span class="tk-muted text-sm">#{{ ticket.number }}</span>
                  <span class="mt-0.5 block font-medium leading-snug">{{ ticket.title }}</span>
                  <span class="mt-2 flex flex-wrap items-center gap-1.5">
                    <app-ticket-badge kind="type" [value]="ticket.type" />
                    <app-ticket-badge kind="priority" [value]="ticket.priority" />
                    @if (blocked().has(ticket.id)) {
                      <span class="tk-badge tk-blocked">{{ t().blocked }}</span>
                    }
                  </span>
                  @if (ticket.changeId && changeById().get(ticket.changeId); as change) {
                    <span class="tk-muted mt-2 block truncate text-sm">
                      <span class="sr-only">{{ t().change }}: </span>
                      {{ t().changeNumber(change.number) }} · {{ change.title }}
                    </span>
                  }
                  <span class="tk-muted mt-2 flex justify-between gap-2 text-sm">
                    <span>{{ ticket.assignee || t().unassigned }}</span>
                    @if (ticket.comments.length) {
                      <span>{{ t().commentCount(ticket.comments.length) }}</span>
                    }
                  </span>
                </button>
              </li>
            } @empty {
              <li
                class="tk-muted rounded-xl border border-dashed border-(--tk-border) p-4 text-center text-sm"
              >
                {{ t().noTickets }}
              </li>
            }
          </ul>
        </section>
      }
    </div>
    <p class="tk-muted mt-3 text-sm">{{ t().boardHint }}</p>
  `,
})
export class TicketBoard {
  private readonly service = inject(TicketService);

  protected readonly t = inject(TicketI18nService).t;
  protected readonly blocked = this.service.blocked;
  protected readonly changeById = this.service.changeById;

  public tickets = input.required<Ticket[]>();

  public opened = output<Ticket>();
  public moved = output<{ id: string; status: TicketStatus }>();

  // Most urgent first, then most recently updated
  protected columns = computed(() =>
    TICKET_STATUSES.map((status) => ({
      status,
      tickets: this.tickets()
        .filter((t) => t.status === status)
        .sort(
          (a, b) =>
            TICKET_PRIORITIES.indexOf(b.priority) - TICKET_PRIORITIES.indexOf(a.priority) ||
            b.updatedAt.localeCompare(a.updatedAt),
        ),
    })),
  );

  protected dropped(event: CdkDragDrop<TicketStatus, TicketStatus, Ticket>): void {
    const status = event.container.data;
    if (event.item.data.status !== status) {
      this.moved.emit({ id: event.item.data.id, status });
    }
  }
}
