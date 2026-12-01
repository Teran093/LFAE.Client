import { Component, computed, inject, input } from '@angular/core';
import { TicketService } from '../../../../core/services/ticket.service';
import { TicketI18nService } from '../../../../core/services/ticket-i18n.service';

/** Status pill, progress bar and counts of one change. The bar repeats the text, so it's hidden. */
@Component({
  selector: 'app-change-progress',
  host: { class: 'flex flex-col gap-1.5' },
  template: `
    @if (stats(); as s) {
      <span class="flex flex-wrap items-center gap-2">
        <span class="tk-badge" [class]="'tk-change-' + s.status">
          {{ t().changeStatuses[s.status] }}
        </span>
        <span>{{ s.total ? t().progress(s.done, s.total) : t().ticketCount(0) }}</span>
        @if (s.blocked) {
          <span class="tk-badge tk-blocked">{{ t().blockedCount(s.blocked) }}</span>
        }
      </span>
      <span class="tk-progress" aria-hidden="true">
        <span [style.width.%]="s.total ? (s.done / s.total) * 100 : 0"></span>
      </span>
    }
  `,
})
export class ChangeProgress {
  private readonly service = inject(TicketService);

  public changeId = input.required<string>();

  protected readonly t = inject(TicketI18nService).t;
  protected stats = computed(() => this.service.changeStats().get(this.changeId()));
}
