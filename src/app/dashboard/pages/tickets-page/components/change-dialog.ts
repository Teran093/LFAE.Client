import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TicketChange, TicketChangeDraft, TicketDraft } from '../../../../core/models/ticket';
import { TicketService } from '../../../../core/services/ticket.service';
import { TicketI18nService } from '../../../../core/services/ticket-i18n.service';
import { TICKET_LIMITS } from '../../../../shared/utils/tickets';
import { parsePlan } from '../plan-parser';
import { TicketBadge } from './ticket-badge';

/**
 * Side sheet to create or edit a change. When creating one, or in "add" mode, a pasted plan
 * (one ticket per line) becomes its tickets in a single step.
 */
@Component({
  imports: [TicketBadge],
  selector: 'app-change-dialog',
  templateUrl: './change-dialog.html',
})
export class ChangeDialog {
  private readonly service = inject(TicketService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** The change to edit or add tickets to; null creates a new one. */
  public change = input<TicketChange | null>(null);
  /** "add" only shows the plan box, to add several tickets to an existing change. */
  public mode = input<'edit' | 'add'>('edit');

  public closed = output<void>();
  /** Id of the change that was created or changed, so the page can show it. */
  public saved = output<string>();
  /** The change was deleted. */
  public deleted = output<void>();

  protected readonly i18n = inject(TicketI18nService);
  protected readonly t = this.i18n.t;
  protected readonly limits = TICKET_LIMITS;
  protected readonly team = this.service.team;
  protected readonly saving = this.service.saving;
  protected readonly error = this.service.error;

  protected draft = linkedSignal<TicketChangeDraft>(() => {
    const c = this.change();
    return c
      ? { title: c.title, goal: c.goal, owner: c.owner }
      : { title: '', goal: '', owner: this.service.me() };
  });
  protected plan = signal('');
  protected planned = computed(() => parsePlan(this.plan(), { type: 'Task', priority: 'Medium' }));
  protected tooMany = computed(() => this.planned().length > TICKET_LIMITS.batch);
  protected showFields = computed(() => this.mode() === 'edit');
  protected showPlan = computed(() => this.mode() === 'add' || !this.change());
  /** Old owners stay selectable after leaving the team. */
  protected people = computed(() =>
    [...new Set([...this.team(), this.draft().owner])].filter(Boolean),
  );
  protected titleMissing = signal(false);
  protected confirmDelete = signal(false);

  constructor() {
    afterNextRender(() => {
      const dialog = this.dialog().nativeElement;
      dialog.showModal();
      // showModal focuses the first button (Close); start on the first field instead
      dialog
        .querySelector<HTMLElement>(this.showFields() ? '#tk-change-title' : '#tk-plan')
        ?.focus();
    });
  }

  protected pick(key: keyof TicketChangeDraft, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.draft.update((d) => ({ ...d, [key]: value }));
    if (key === 'title') {
      this.titleMissing.set(false);
    }
  }

  protected typed(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const draft = this.draft();
    const original = this.change();
    if (this.showFields() && !draft.title.trim()) {
      this.titleMissing.set(true);
      return;
    }
    if (this.tooMany()) {
      return;
    }
    const me = this.service.me();
    const tickets: TicketDraft[] = this.planned().map((p) => ({
      ...p,
      description: '',
      status: 'Open',
      assignee: '',
      reporter: me,
      changeId: original?.id ?? '',
    }));
    let ok: boolean;
    if (!original) {
      ok = await this.service.apply({ op: 'createChange', change: draft, tickets });
    } else if (this.mode() === 'add') {
      ok = !tickets.length || (await this.service.apply({ op: 'addTickets', tickets }));
    } else {
      ok = await this.service.apply({ op: 'updateChange', id: original.id, changes: draft });
    }
    if (ok) {
      // A new change is the one with the highest number
      const id =
        original?.id ??
        this.service
          .changes()
          .reduce<TicketChange | null>(
            (last, c) => (!last || c.number > last.number ? c : last),
            null,
          )?.id;
      if (id) {
        this.saved.emit(id);
      }
      this.close();
    }
  }

  protected async remove(deleteTickets: boolean): Promise<void> {
    const id = this.change()?.id;
    if (id && (await this.service.apply({ op: 'deleteChange', id, deleteTickets }))) {
      this.deleted.emit();
      this.close();
    }
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }
}
