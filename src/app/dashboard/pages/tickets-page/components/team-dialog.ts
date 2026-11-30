import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TicketService } from '../../../../core/services/ticket.service';
import { TicketI18nService } from '../../../../core/services/ticket-i18n.service';
import { TICKET_LIMITS } from '../../../../shared/utils/tickets';

interface Row {
  /** Name when the panel opened; '' for new rows. Used to rename tickets. */
  original: string;
  name: string;
}

/** Side sheet to add, rename or remove the team members shared by everyone. */
@Component({
  selector: 'app-team-dialog',
  template: `
    <dialog
      #dialog
      class="tk-sheet bg-(--tk-panel) text-(--tk-text)"
      aria-labelledby="team-dialog-title"
      (close)="closed.emit()"
    >
      <form class="flex min-h-full flex-col" (submit)="save($event)">
        <header
          class="flex items-center justify-between gap-3 border-b border-(--tk-border) px-5 py-3"
        >
          <h2 id="team-dialog-title" class="font-display text-xl font-bold">{{ t().teamTitle }}</h2>
          <button type="button" class="tk-btn" (click)="close()">{{ t().close }}</button>
        </header>
        <div class="grow px-5 py-4">
          <p class="tk-muted mb-4">{{ t().teamHelp }}</p>
          <ul class="flex list-none flex-col gap-2 p-0">
            @for (row of rows(); track $index) {
              <li class="flex gap-2">
                <label class="sr-only" [for]="'tk-member-' + $index">{{
                  t().memberName($index + 1)
                }}</label>
                <input
                  [id]="'tk-member-' + $index"
                  class="tk-field"
                  [value]="row.name"
                  [maxLength]="maxName"
                  (input)="rename($index, $event)"
                />
                <button type="button" class="tk-btn" (click)="remove($index)">
                  {{ t().remove }}<span class="sr-only"> {{ row.name }}</span>
                </button>
              </li>
            }
          </ul>
          <button type="button" class="tk-btn mt-3" (click)="add()">{{ t().addMember }}</button>
        </div>
        <footer class="flex flex-wrap gap-2 border-t border-(--tk-border) px-5 py-3">
          @if (error() === 'save') {
            <p role="alert" class="w-full rounded-md bg-danger-soft p-2 text-danger">
              {{ t().errorSave }}
            </p>
          }
          <button type="submit" class="tk-btn tk-btn-primary" [disabled]="saving()">
            {{ t().saveTeam }}
          </button>
          <button type="button" class="tk-btn" (click)="close()">{{ t().cancel }}</button>
        </footer>
      </form>
    </dialog>
  `,
})
export class TeamDialog {
  private readonly service = inject(TicketService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  public closed = output<void>();

  protected readonly t = inject(TicketI18nService).t;
  protected readonly maxName = TICKET_LIMITS.name;
  protected readonly saving = this.service.saving;
  protected readonly error = this.service.error;
  protected rows = signal<Row[]>(this.service.team().map((name) => ({ original: name, name })));

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected rename(index: number, event: Event): void {
    const name = (event.target as HTMLInputElement).value;
    this.rows.update((rows) => rows.map((r, i) => (i === index ? { ...r, name } : r)));
  }

  protected add(): void {
    this.rows.update((rows) => [...rows, { original: '', name: '' }]);
    // Move focus to the new, empty field
    setTimeout(() => document.getElementById(`tk-member-${this.rows().length - 1}`)?.focus());
  }

  protected remove(index: number): void {
    this.rows.update((rows) => rows.filter((_, i) => i !== index));
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const rows = this.rows().map((r) => ({ ...r, name: r.name.trim() }));
    const renames = Object.fromEntries(
      rows
        .filter((r) => r.original && r.name && r.name !== r.original)
        .map((r) => [r.original, r.name]),
    );
    const team = rows.map((r) => r.name).filter(Boolean);
    if (await this.service.apply({ op: 'setTeam', team, renames })) {
      this.close();
    }
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }
}
