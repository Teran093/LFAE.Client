import { HttpClient } from '@angular/common/http';
import { computed, inject, isDevMode, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../errors/app-error';
import { ChangeStatus, Ticket, TicketBoard, TicketChange, TicketOp } from '../models/ticket';
import {
  applyTicketOp,
  createSampleBoard,
  isTicketBoard,
  TICKETS_ENDPOINT,
} from '../../shared/utils/tickets';

/** How far along a change is. */
export interface ChangeStats {
  total: number;
  done: number;
  blocked: number;
  status: ChangeStatus;
}

const LOCAL_KEY = 'tickets.localBoard';
const ME_KEY = 'tickets.me';

/**
 * Reads and changes the team's ticket board through the Worker endpoint (src/server/tickets.ts).
 * Uses HttpClient instead of httpResource because the board is also polled and set after writes.
 */
@Service()
export class TicketService {
  private readonly http = inject(HttpClient);

  /** The latest board, or null before the first load. */
  public readonly board = signal<TicketBoard | null>(null);
  /** What last failed, shown on the page in the current language. */
  public readonly error = signal<'load' | 'save' | null>(null);
  public readonly saving = signal(false);
  /**
   * Dev only: `ng serve` doesn't run the Worker, so the board is kept in this browser instead.
   */
  public readonly localMode = signal(false);

  /** Name of the person using this browser: comment author and default reporter. */
  public readonly me = signal('');

  public readonly tickets = computed<Ticket[]>(() => this.board()?.tickets ?? []);
  public readonly team = computed<string[]>(() => this.board()?.team ?? []);
  public readonly changes = computed<TicketChange[]>(() => this.board()?.changes ?? []);

  public readonly ticketById = computed(() => new Map(this.tickets().map((t) => [t.id, t])));
  public readonly changeById = computed(() => new Map(this.changes().map((c) => [c.id, c])));

  /** Ids of the tickets that still wait for a dependency that isn't Done. */
  public readonly blocked = computed(() => {
    const byId = this.ticketById();
    return new Set(
      this.tickets()
        .filter((t) => t.status !== 'Done')
        .filter((t) => t.dependsOn?.some((id) => byId.get(id)?.status !== 'Done'))
        .map((t) => t.id),
    );
  });

  /** Each change's tickets, in the order they were added (roughly the order to do them). */
  public readonly ticketsByChange = computed(() => {
    const groups = new Map<string, Ticket[]>();
    for (const t of [...this.tickets()].sort((a, b) => a.number - b.number)) {
      if (t.changeId) {
        groups.set(t.changeId, [...(groups.get(t.changeId) ?? []), t]);
      }
    }
    return groups;
  });

  /** Progress of each change, worked out from its tickets. */
  public readonly changeStats = computed(() => {
    const blocked = this.blocked();
    const stats = new Map<string, ChangeStats>();
    for (const c of this.changes()) {
      const tickets = this.ticketsByChange().get(c.id) ?? [];
      const done = tickets.filter((t) => t.status === 'Done').length;
      stats.set(c.id, {
        total: tickets.length,
        done,
        blocked: tickets.filter((t) => blocked.has(t.id)).length,
        status:
          tickets.length && done === tickets.length
            ? 'done'
            : tickets.some((t) => t.status !== 'Open')
              ? 'active'
              : 'planned',
      });
    }
    return stats;
  });

  /** Browser only: brings back the name chosen on an earlier visit. */
  public restoreMe(): void {
    try {
      this.me.set(localStorage.getItem(ME_KEY) ?? '');
    } catch {
      // Storage blocked: the person picks their name again
    }
  }

  public setMe(name: string): void {
    this.me.set(name);
    try {
      localStorage.setItem(ME_KEY, name);
    } catch {
      // The choice just isn't remembered
    }
  }

  /** Loads the board; quiet reloads (polling) don't touch the error while a save runs. */
  public async load(): Promise<void> {
    if (this.localMode()) {
      return;
    }
    try {
      const board = await firstValueFrom(this.http.get<TicketBoard>(TICKETS_ENDPOINT));
      if (!this.saving()) {
        this.board.set(board);
        this.error.set(null);
      }
    } catch (err) {
      this.handled(err);
      if (isDevMode() && !this.board()) {
        this.startLocalMode();
        return;
      }
      this.error.set('load');
    }
  }

  /** Applies one change on the server and shows the board it returns. Resolves to success. */
  public async apply(op: TicketOp): Promise<boolean> {
    this.saving.set(true);
    try {
      if (this.localMode()) {
        return this.applyLocally(op);
      }
      const board = await firstValueFrom(this.http.post<TicketBoard>(TICKETS_ENDPOINT, op));
      this.board.set(board);
      this.error.set(null);
      return true;
    } catch (err) {
      this.handled(err);
      this.error.set('save');
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  // The page shows the error itself, so the global handler must not notify again
  private handled(err: unknown): void {
    if (err instanceof AppError) {
      err.markAsHandled();
    }
  }

  private startLocalMode(): void {
    this.localMode.set(true);
    let board: unknown;
    try {
      board = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? 'null');
    } catch {
      board = null;
    }
    this.board.set(
      isTicketBoard(board) ? board : createSampleBoard(new Date(), () => crypto.randomUUID()),
    );
    this.error.set(null);
  }

  private applyLocally(op: TicketOp): boolean {
    const current = this.board();
    if (!current) {
      return false;
    }
    const result = applyTicketOp(current, op, new Date().toISOString(), () => crypto.randomUUID());
    if ('error' in result) {
      this.error.set('save');
      return false;
    }
    this.board.set(result.board);
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(result.board));
    } catch {
      // Storage may be full or blocked; the board still works for this visit
    }
    return true;
  }
}
