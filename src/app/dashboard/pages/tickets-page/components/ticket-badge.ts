import { Component, computed, inject, input } from '@angular/core';
import { TicketPriority, TicketType } from '../../../../core/models/ticket';
import { TicketI18nService } from '../../../../core/services/ticket-i18n.service';

const MARKS: Record<string, string> = { Urgent: '!!', High: '!', Bug: '●' };

/** Color-coded pill for a ticket's type or priority. The label is always written out. */
@Component({
  selector: 'app-ticket-badge',
  template: `<span [class]="classes()">
    @if (mark()) {
      <span aria-hidden="true">{{ mark() }}</span>
    }
    @if (kind() === 'priority') {
      <span class="sr-only">{{ t().priority }}:</span>
    }
    {{ label() }}
  </span>`,
})
export class TicketBadge {
  protected readonly t = inject(TicketI18nService).t;

  public kind = input.required<'type' | 'priority'>();
  /** The stored (English) value; it picks the color and the translated label. */
  public value = input.required<TicketType | TicketPriority>();

  protected mark = computed(() => MARKS[this.value()] ?? '');
  protected label = computed(() =>
    this.kind() === 'type'
      ? this.t().types[this.value() as TicketType]
      : this.t().priorities[this.value() as TicketPriority],
  );
  protected classes = computed(
    () =>
      `tk-badge ${this.kind() === 'type' ? 'tk-type-' : 'tk-prio-'}${this.value().toLowerCase()}`,
  );
}
