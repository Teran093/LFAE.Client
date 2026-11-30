import { HttpClient } from '@angular/common/http';
import { computed, inject, isDevMode, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../errors/app-error';
import { Ticket, TicketBoard, TicketOp } from '../models/ticket';
import {
  applyTicketOp,
  createSampleBoard,
  isTicketBoard,
  TICKETS_ENDPOINT,
} from '../../shared/utils/tickets';

const LOCAL_KEY = 'tickets.localBoard';

/**
 * Reads and changes the team's ticket board through the Worker endpoint (src/server/tickets.ts).
 * Uses HttpClient instead of httpResource because the board is also polled and set after writes.
 */
@Service()
export class TicketService {
  private readonly http = inject(HttpClient);

  /** The latest board, or null before the first load. */
  public readonly board = signal<TicketBoard | null>(null);
  /** Message of the last failed load or save, shown on the page. */
  public readonly error = signal<string | null>(null);
  public readonly saving = signal(false);
  /**
   * Dev only: `ng serve` doesn't run the Worker, so the board is kept in this browser instead.
   */
  public readonly localMode = signal(false);

  public readonly tickets = computed<Ticket[]>(() => this.board()?.tickets ?? []);
  public readonly team = computed<string[]>(() => this.board()?.team ?? []);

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
      this.error.set('Could not load the tickets. Check your connection and try again.');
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
      const detail = err instanceof AppError && err.code === 'VALIDATION_ERROR' ? err.message : '';
      this.error.set(detail || 'Your change was not saved. Please try again.');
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
      this.error.set(result.error);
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
