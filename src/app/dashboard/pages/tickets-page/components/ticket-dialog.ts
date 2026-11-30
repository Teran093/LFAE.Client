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
import {
  Ticket,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TICKET_TYPES,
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
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** The ticket as it was when opened; null creates a new one. */
  public ticket = input<Ticket | null>(null);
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

  protected draft = linkedSignal<TicketDraft>(() => {
    const t = this.ticket();
    return t
      ? {
          title: t.title,
          description: t.description,
          type: t.type,
          priority: t.priority,
          status: t.status,
          assignee: t.assignee,
          reporter: t.reporter,
        }
      : {
          title: '',
          description: '',
          type: 'Feature',
          priority: 'Medium',
          status: 'Open',
          assignee: '',
          reporter: this.me(),
        };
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
      const changes = Object.fromEntries(
        Object.entries(draft).filter(([k, v]) => original[k as keyof TicketDraft] !== v),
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
}
