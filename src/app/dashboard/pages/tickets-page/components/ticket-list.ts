import { Component, computed, inject, input, output } from '@angular/core';
import { Ticket } from '../../../../core/models/ticket';
import { TicketI18nService } from '../../../../core/services/ticket-i18n.service';
import { TicketBadge } from './ticket-badge';

/** Table of tickets, most recently updated first. */
@Component({
  imports: [TicketBadge],
  selector: 'app-ticket-list',
  template: `
    <div class="tk-panel overflow-x-auto">
      <table class="w-full min-w-[44rem] border-collapse text-left">
        <caption class="sr-only">
          {{
            t().title
          }}
        </caption>
        <thead>
          <tr class="border-b border-(--tk-border) text-sm">
            <th scope="col" class="p-3">#</th>
            <th scope="col" class="p-3">{{ t().csv.title }}</th>
            <th scope="col" class="p-3">{{ t().type }}</th>
            <th scope="col" class="p-3">{{ t().priority }}</th>
            <th scope="col" class="p-3">{{ t().status }}</th>
            <th scope="col" class="p-3">{{ t().assignee }}</th>
            <th scope="col" class="p-3">{{ t().updated }}</th>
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
              <td class="p-3 whitespace-nowrap">{{ t().statuses[ticket.status] }}</td>
              <td class="p-3">{{ ticket.assignee || t().unassigned }}</td>
              <td class="tk-muted p-3 whitespace-nowrap">{{ i18n.date(ticket.updatedAt) }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TicketList {
  protected readonly i18n = inject(TicketI18nService);
  protected readonly t = this.i18n.t;

  public tickets = input.required<Ticket[]>();

  public opened = output<Ticket>();

  protected sorted = computed(() =>
    [...this.tickets()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  );
}
