import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  Ticket,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TICKET_TYPES,
  TicketCheck,
  TicketDraft,
} from '../../../../core/models/ticket';
import { TicketService } from '../../../../core/services/ticket.service';
import { TicketI18nService } from '../../../../core/services/ticket-i18n.service';
import { TICKET_LIMITS } from '../../../../shared/utils/tickets';

/** Side sheet to create a ticket, or to edit one and read and add its comments. */
@Component({
  selector: 'app-ticket-dialog',
  templateUrl: './ticket-dialog.html',
})
export class TicketDialog {
  private readonly service = inject(TicketService);
  private readonly injector = inject(Injector);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** The ticket as it was when opened; null creates a new one. */
  public ticket = input<Ticket | null>(null);
  /** Change a new ticket starts in, when it is created from a change's page. */
  public changeId = input('');
  public closed = output<void>();

  protected readonly i18n = inject(TicketI18nService);
  protected readonly t = this.i18n.t;
  protected readonly types = TICKET_TYPES;
  protected readonly priorities = TICKET_PRIORITIES;
  protected readonly statuses = TICKET_STATUSES;
  protected readonly limits = TICKET_LIMITS;
  protected readonly team = this.service.team;
  /** The person using this browser; author of comments and default reporter. */
  protected readonly me = this.service.me;
  protected readonly saving = this.service.saving;
  protected readonly error = this.service.error;

  protected readonly changes = this.service.changes;
  protected readonly ticketById = this.service.ticketById;
  protected readonly blocked = this.service.blocked;

  protected draft = linkedSignal<TicketDraft>(() => {
    const t = this.ticket();
    return t
      ? toDraft(t)
      : {
          title: '',
          description: '',
          type: this.changeId() ? 'Task' : 'Feature',
          priority: 'Medium',
          status: 'Open',
          assignee: '',
          reporter: this.me(),
          changeId: this.changeId(),
          dependsOn: [],
          checklist: [],
        };
  });
  /** Tickets this one can depend on: its change's first, never one that already waits for it. */
  protected dependencyOptions = computed(() => {
    const self = this.ticket()?.id;
    const draft = this.draft();
    const waiting = self ? this.waitingOn(self) : new Set<string>();
    const free = this.service
      .tickets()
      .filter((t) => t.id !== self && !waiting.has(t.id) && !draft.dependsOn?.includes(t.id))
      .sort((a, b) => a.number - b.number);
    const inChange = draft.changeId ? free.filter((t) => t.changeId === draft.changeId) : [];
    return { inChange, other: free.filter((t) => !inChange.includes(t)) };
  });
  /** The stored ticket, so new comments show up right away. */
  protected live = computed(() => {
    const id = this.ticket()?.id;
    return this.service.tickets().find((t) => t.id === id) ?? null;
  });
  /** Old names stay selectable even after someone leaves the team. */
  protected people = computed(() => {
    const d = this.draft();
    return [...new Set([...this.team(), d.assignee, d.reporter].filter(Boolean))];
  });
  protected comment = signal('');
  protected confirmDelete = signal(false);
  protected titleMissing = signal(false);

  constructor() {
    afterNextRender(() => {
      const dialog = this.dialog().nativeElement;
      dialog.showModal();
      // showModal focuses the first button (Close); start on the title instead
      dialog.querySelector<HTMLInputElement>('#tk-title')?.focus();
    });
  }

  protected set<K extends keyof TicketDraft>(key: K, value: TicketDraft[K]): void {
    this.draft.update((d) => ({ ...d, [key]: value }));
    if (key === 'title') {
      this.titleMissing.set(false);
    }
  }

  /** Reads a control's value into the draft; the controls only offer valid values. */
  protected pick(key: keyof TicketDraft, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.set(key, value as never);
  }

  protected setMe(event: Event): void {
    this.service.setMe((event.target as HTMLSelectElement).value);
  }

  protected addDependency(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const id = select.value;
    if (id) {
      this.set('dependsOn', [...(this.draft().dependsOn ?? []), id]);
    }
    select.value = '';
  }

  protected removeDependency(id: string): void {
    this.set(
      'dependsOn',
      (this.draft().dependsOn ?? []).filter((other) => other !== id),
    );
  }

  protected editCheck(index: number, changes: Partial<TicketCheck>): void {
    this.set(
      'checklist',
      (this.draft().checklist ?? []).map((c, i) => (i === index ? { ...c, ...changes } : c)),
    );
  }

  protected addCheck(): void {
    const list = this.draft().checklist ?? [];
    this.set('checklist', [...list, { text: '', done: false }]);
    // Move focus to the new, empty line once it is rendered
    afterNextRender(() => document.getElementById(`tk-check-${list.length}`)?.focus(), {
      injector: this.injector,
    });
  }

  protected removeCheck(index: number): void {
    this.set(
      'checklist',
      (this.draft().checklist ?? []).filter((_, i) => i !== index),
    );
  }

  protected checked(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }

  protected typed(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const draft = this.draft();
    if (!draft.title.trim()) {
      this.titleMissing.set(true);
      return;
    }
    const original = this.ticket();
    let ok: boolean;
    if (original) {
      // Send only what changed, so edits by others to other fields are kept
      const before = toDraft(original);
      const changes = Object.fromEntries(
        Object.entries(draft).filter(
          ([k, v]) => JSON.stringify(before[k as keyof TicketDraft]) !== JSON.stringify(v),
        ),
      );
      ok = Object.keys(changes).length
        ? await this.service.apply({ op: 'update', id: original.id, changes })
        : true;
    } else {
      ok = await this.service.apply({ op: 'create', ticket: draft });
    }
    if (ok) {
      this.close();
    }
  }

  protected async addComment(): Promise<void> {
    const id = this.ticket()?.id;
    const text = this.comment().trim();
    if (!id || !text || !this.me()) {
      return;
    }
    if (await this.service.apply({ op: 'comment', id, author: this.me(), text })) {
      this.comment.set('');
    }
  }

  protected async remove(): Promise<void> {
    const id = this.ticket()?.id;
    if (id && (await this.service.apply({ op: 'delete', id }))) {
      this.close();
    }
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  // Tickets that depend on `id`, directly or through others: picking one would make a loop
  private waitingOn(id: string): Set<string> {
    const found = new Set<string>();
    const queue = [id];
    while (queue.length) {
      const current = queue.pop();
      for (const t of this.service.tickets()) {
        if (t.dependsOn?.includes(current ?? '') && !found.has(t.id)) {
          found.add(t.id);
          queue.push(t.id);
        }
      }
    }
    return found;
  }
}

/** The editable fields of a ticket, with the optional ones filled in. */
function toDraft(t: Ticket): TicketDraft {
  return {
    title: t.title,
    description: t.description,
    type: t.type,
    priority: t.priority,
    status: t.status,
    assignee: t.assignee,
    reporter: t.reporter,
    changeId: t.changeId ?? '',
    dependsOn: t.dependsOn ?? [],
    checklist: t.checklist ?? [],
  };
}
