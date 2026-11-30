import { Component, computed, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Ticket } from '../../../../core/models/ticket';
import { TicketBadge } from './ticket-badge';

/** Table of tickets, most recently updated first. */
@Component({
  imports: [TicketBadge, DatePipe],
  selector: 'app-ticket-list',
  template: `
    <div class="tk-panel overflow-x-auto">
      <table class="w-full min-w-[44rem] border-collapse text-left">
        <caption class="sr-only">
          Tickets
        </caption>
        <thead>
          <tr class="border-b border-(--tk-border) text-sm">
            <th scope="col" class="p-3">#</th>
            <th scope="col" class="p-3">Title</th>
            <th scope="col" class="p-3">Type</th>
            <th scope="col" class="p-3">Priority</th>
            <th scope="col" class="p-3">Status</th>
            <th scope="col" class="p-3">Assignee</th>
            <th scope="col" class="p-3">Updated</th>
          </tr>
        </thead>
        <tbody>
          @for (ticket of sorted(); track ticket.id) {
            <tr class="border-b border-(--tk-border) last:border-0 hover:bg-(--tk-col)">
              <td class="tk-muted p-3">{{ ticket.number }}</td>
              <td class="p-1">
                <button
                  type="button"
                  class="min-h-11 w-full rounded-md px-2 text-left font-medium underline-offset-4 hover:underline"
                  (click)="opened.emit(ticket)"
                >
                  {{ ticket.title }}
                </button>
              </td>
              <td class="p-3"><app-ticket-badge kind="type" [value]="ticket.type" /></td>
              <td class="p-3"><app-ticket-badge kind="priority" [value]="ticket.priority" /></td>
              <td class="p-3 whitespace-nowrap">{{ ticket.status }}</td>
              <td class="p-3">{{ ticket.assignee || 'Unassigned' }}</td>
              <td class="tk-muted p-3 whitespace-nowrap">
                {{ ticket.updatedAt | date: 'd MMM, HH:mm' }}
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TicketList {
  public tickets = input.required<Ticket[]>();

  public opened = output<Ticket>();

  protected sorted = computed(() =>
    [...this.tickets()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  );
}
