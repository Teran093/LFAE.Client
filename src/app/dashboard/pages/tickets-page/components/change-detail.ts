import { Component, computed, inject, input, output } from '@angular/core';
import { Ticket, TicketChange } from '../../../../core/models/ticket';
import { TicketService } from '../../../../core/services/ticket.service';
import { TicketI18nService } from '../../../../core/services/ticket-i18n.service';
import { ChangeProgress } from './change-progress';
import { TicketBadge } from './ticket-badge';

/** One change: its goal and progress, and its tickets in the order to do them. */
@Component({
  imports: [ChangeProgress, TicketBadge],
  selector: 'app-change-detail',
  template: `
    <button type="button" class="tk-btn self-start" (click)="back.emit()">
      <span aria-hidden="true">←</span> {{ t().backToChanges }}
    </button>

    <section class="tk-panel flex flex-col gap-3 p-5" aria-labelledby="tk-change-heading">
      <p class="tk-muted">{{ t().changeNumber(change().number) }}</p>
      <h2 id="tk-change-heading" class="font-display text-2xl font-bold">{{ change().title }}</h2>
      @if (change().goal) {
        <p class="max-w-3xl whitespace-pre-line">
          <strong>{{ t().goal }}:</strong> {{ change().goal }}
        </p>
      }
      <p>
        <strong>{{ t().owner }}:</strong> {{ change().owner || t().unassigned }}
      </p>
      <app-change-progress class="max-w-xl" [changeId]="change().id" />
      <div class="flex flex-wrap gap-2 pt-1">
        <button type="button" class="tk-btn tk-btn-primary" (click)="addTicket.emit()">
          {{ t().addTicket }}
        </button>
        <button type="button" class="tk-btn" (click)="addSeveral.emit()">
          {{ t().addSeveral }}
        </button>
        <button type="button" class="tk-btn" (click)="edit.emit()">{{ t().editChange }}</button>
      </div>
    </section>

    @if (tickets().length) {
      <div class="tk-panel overflow-x-auto">
        <table class="w-full min-w-[48rem] border-collapse text-left">
          <caption class="sr-only">
            {{
              change().title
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
              <th scope="col" class="p-3">{{ t().dependsOn }}</th>
            </tr>
          </thead>
          <tbody>
            @for (ticket of tickets(); track ticket.id) {
              <tr
                class="border-b border-(--tk-border) last:border-0 hover:bg-(--tk-col)"
                [class.opacity-75]="ticket.status === 'Done'"
              >
                <td class="tk-muted p-3">{{ ticket.number }}</td>
                <td class="p-1">
                  <button
                    type="button"
                    class="min-h-11 w-full rounded-md px-2 text-left font-medium underline-offset-4 hover:underline"
                    [class.line-through]="ticket.status === 'Done'"
                    (click)="opened.emit(ticket)"
                  >
                    {{ ticket.title }}
                  </button>
                  @if (ticket.checklist?.length) {
                    <span class="tk-muted block px-2 pb-1 text-sm">
                      {{ t().checkProgress(checksDone(ticket), ticket.checklist?.length ?? 0) }}
                    </span>
                  }
                </td>
                <td class="p-3"><app-ticket-badge kind="type" [value]="ticket.type" /></td>
                <td class="p-3"><app-ticket-badge kind="priority" [value]="ticket.priority" /></td>
                <td class="p-3 whitespace-nowrap">{{ t().statuses[ticket.status] }}</td>
                <td class="p-3">{{ ticket.assignee || t().unassigned }}</td>
                <td class="p-3">
                  @if (blocked().has(ticket.id)) {
                    <span class="tk-badge tk-blocked">{{ t().blocked }}</span>
                    <span class="mt-1 block text-sm">{{ t().waitingFor(waiting(ticket)) }}</span>
                  } @else if (ticket.dependsOn?.length) {
                    <span class="tk-muted text-sm">{{ numbers(ticket.dependsOn ?? []) }}</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <p class="tk-muted text-sm">{{ t().changeOrderHint }}</p>
    } @else {
      <p class="tk-panel p-6">{{ t().emptyChange }}</p>
    }
  `,
  host: { class: 'flex flex-col gap-4' },
})
export class ChangeDetail {
  private readonly service = inject(TicketService);

  public change = input.required<TicketChange>();

  public back = output<void>();
  public opened = output<Ticket>();
  public addTicket = output<void>();
  public addSeveral = output<void>();
  public edit = output<void>();

  protected readonly t = inject(TicketI18nService).t;
  protected readonly blocked = this.service.blocked;
  protected tickets = computed(() => this.service.ticketsByChange().get(this.change().id) ?? []);

  protected checksDone(ticket: Ticket): number {
    return ticket.checklist?.filter((c) => c.done).length ?? 0;
  }

  /** "#3, #5" for the given ticket ids. */
  protected numbers(ids: string[]): string {
    const byId = this.service.ticketById();
    return ids
      .map((id) => byId.get(id)?.number)
      .filter((n) => n !== undefined)
      .map((n) => `#${n}`)
      .join(', ');
  }

  /** The dependencies that aren't done yet. */
  protected waiting(ticket: Ticket): string {
    const byId = this.service.ticketById();
    return this.numbers((ticket.dependsOn ?? []).filter((id) => byId.get(id)?.status !== 'Done'));
  }
}
