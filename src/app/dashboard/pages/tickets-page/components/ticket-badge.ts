import { Component, computed, input } from '@angular/core';

const MARKS: Record<string, string> = { Urgent: '!!', High: '!', Bug: '●' };

/** Color-coded pill for a ticket's type or priority. The label is always written out. */
@Component({
  selector: 'app-ticket-badge',
  template: `<span [class]="classes()">
    @if (mark()) {
      <span aria-hidden="true">{{ mark() }}</span>
    }
    @if (kind() === 'priority') {
      <span class="sr-only">Priority:</span>
    }
    {{ value() }}
  </span>`,
})
export class TicketBadge {
  public kind = input.required<'type' | 'priority'>();
  public value = input.required<string>();

  protected mark = computed(() => MARKS[this.value()] ?? '');
  protected classes = computed(
    () =>
      `tk-badge ${this.kind() === 'type' ? 'tk-type-' : 'tk-prio-'}${this.value().toLowerCase()}`,
  );
}
