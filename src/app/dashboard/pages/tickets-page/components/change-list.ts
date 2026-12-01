import { Component, computed, inject, output } from '@angular/core';
import { TicketChange } from '../../../../core/models/ticket';
import { TicketService } from '../../../../core/services/ticket.service';
import { TicketI18nService } from '../../../../core/services/ticket-i18n.service';
import { ChangeProgress } from './change-progress';

/** Cards of every change with its progress; unfinished changes come first. */
@Component({
  imports: [ChangeProgress],
  selector: 'app-change-list',
  template: `
    <p class="tk-muted max-w-3xl">{{ t().changesIntro }}</p>
    @if (sorted().length) {
      <ul class="mt-4 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
        @for (change of sorted(); track change.id) {
          <li class="tk-card tk-panel flex">
            <button
              type="button"
              class="flex w-full flex-col gap-2 rounded-xl p-4 text-left"
              (click)="opened.emit(change)"
            >
              <span class="tk-muted text-sm">{{ t().changeNumber(change.number) }}</span>
              <span class="font-display text-lg leading-snug font-bold">{{ change.title }}</span>
              @if (change.goal) {
                <span class="line-clamp-2">{{ change.goal }}</span>
              }
              <span class="mt-auto pt-2">
                <app-change-progress [changeId]="change.id" />
              </span>
              <span class="tk-muted text-sm">{{ change.owner || t().unassigned }}</span>
            </button>
          </li>
        }
      </ul>
    } @else {
      <p class="tk-panel mt-4 p-6">{{ t().noChanges }}</p>
    }
  `,
})
export class ChangeList {
  private readonly service = inject(TicketService);

  public opened = output<TicketChange>();

  protected readonly t = inject(TicketI18nService).t;

  // Done changes sink to the end; newest first otherwise
  protected sorted = computed(() => {
    const stats = this.service.changeStats();
    return [...this.service.changes()].sort(
      (a, b) =>
        Number(stats.get(a.id)?.status === 'done') - Number(stats.get(b.id)?.status === 'done') ||
        b.number - a.number,
    );
  });
}
