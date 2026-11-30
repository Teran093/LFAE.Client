import { afterNextRender, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import {
  Ticket,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TICKET_TYPES,
  TicketStatus,
} from '../../../core/models/ticket';
import { TicketService } from '../../../core/services/ticket.service';
import { TicketI18nService } from '../../../core/services/ticket-i18n.service';
import { TICKET_LANG_NAMES, TICKET_LANGS } from './ticket-strings';
import { TicketBoard } from './components/ticket-board';
import { TicketList } from './components/ticket-list';
import { TicketDialog } from './components/ticket-dialog';
import { TeamDialog } from './components/team-dialog';

type Theme = 'system' | 'light' | 'dark';
type View = 'board' | 'list';

const POLL_MS = 30_000;

function readPref(key: string): string {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function writePref(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private windows may block storage; the choice just isn't remembered
  }
}

/** Internal tracker where the team logs and follows feature requests, bugs and fixes. */
@Component({
  imports: [TicketBoard, TicketList, TicketDialog, TeamDialog],
  selector: 'app-tickets-page',
  templateUrl: './tickets-page.html',
  host: {
    class: 'tk block h-full overflow-y-auto',
    // Screen readers pronounce the interface in the chosen language
    '[attr.lang]': 'i18n.lang()',
    '[class.tk-dark]': "theme() === 'dark'",
    '[class.tk-light]': "theme() === 'light'",
    '(document:keydown)': 'onKey($event)',
  },
})
export class TicketsPage {
  private readonly service = inject(TicketService);

  protected readonly i18n = inject(TicketI18nService);
  protected readonly t = this.i18n.t;
  protected readonly langs = TICKET_LANGS;
  protected readonly langNames = TICKET_LANG_NAMES;
  protected readonly types = TICKET_TYPES;
  protected readonly priorities = TICKET_PRIORITIES;
  protected readonly statuses = TICKET_STATUSES;

  protected readonly board = this.service.board;
  protected readonly error = this.service.error;
  protected readonly localMode = this.service.localMode;
  protected readonly team = this.service.team;
  protected readonly tickets = this.service.tickets;

  protected me = signal('');
  protected view = signal<View>('board');
  protected theme = signal<Theme>('system');

  protected search = signal('');
  protected typeFilter = signal('');
  protected priorityFilter = signal('');
  protected assigneeFilter = signal('');
  protected statusFilter = signal('');

  /** Ticket open in the side sheet: null for a new one, undefined when closed. */
  protected editing = signal<Ticket | null | undefined>(undefined);
  protected teamOpen = signal(false);
  protected confirmClear = signal(false);

  protected filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const assignee = this.assigneeFilter();
    return this.tickets().filter(
      (t) =>
        (!this.typeFilter() || t.type === this.typeFilter()) &&
        (!this.priorityFilter() || t.priority === this.priorityFilter()) &&
        (!this.statusFilter() || t.status === this.statusFilter()) &&
        (!assignee || (assignee === '-' ? !t.assignee : t.assignee === assignee)) &&
        (!query ||
          t.title.toLowerCase().includes(query) ||
          t.description.toLowerCase().includes(query)),
    );
  });

  protected hasFilters = computed(
    () =>
      !!(
        this.search() ||
        this.typeFilter() ||
        this.priorityFilter() ||
        this.assigneeFilter() ||
        this.statusFilter()
      ),
  );

  protected hasSamples = computed(() => this.tickets().some((t) => t.sample));

  /** Assignees to filter by: the team plus anyone still assigned after leaving it. */
  protected assignees = computed(() => [
    ...new Set([
      ...this.team(),
      ...this.tickets()
        .map((t) => t.assignee)
        .filter(Boolean),
    ]),
  ]);

  protected summary = computed(() => {
    const open = this.tickets().filter((t) => t.status !== 'Done');
    const weekStart = this.startOfWeek().toISOString();
    return {
      bugs: open.filter((t) => t.type === 'Bug').length,
      features: open.filter((t) => t.type === 'Feature').length,
      urgent: open.filter((t) => t.priority === 'Urgent').length,
      doneThisWeek: this.tickets().filter(
        (t) => t.status === 'Done' && (t.doneAt ?? '') >= weekStart,
      ).length,
    };
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Browser only: the dashboard renders on the client, but storage and timers stay guarded
    afterNextRender(() => {
      this.i18n.restore();
      this.me.set(readPref('tickets.me'));
      this.view.set(readPref('tickets.view') === 'list' ? 'list' : 'board');
      const theme = readPref('tickets.theme');
      this.theme.set(theme === 'light' || theme === 'dark' ? theme : 'system');
      void this.service.load();
      // Keep everyone's board in sync without a manual refresh
      const timer = setInterval(() => {
        if (document.visibilityState === 'visible' && this.editing() === undefined) {
          void this.service.load();
        }
      }, POLL_MS);
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected setMe(name: string): void {
    this.me.set(name);
    writePref('tickets.me', name);
  }

  protected setView(view: View): void {
    this.view.set(view);
    writePref('tickets.view', view);
  }

  protected setTheme(theme: string): void {
    const next: Theme = theme === 'light' || theme === 'dark' ? theme : 'system';
    this.theme.set(next);
    writePref('tickets.theme', next);
  }

  protected clearFilters(): void {
    this.search.set('');
    this.typeFilter.set('');
    this.priorityFilter.set('');
    this.assigneeFilter.set('');
    this.statusFilter.set('');
  }

  protected move(change: { id: string; status: TicketStatus }): void {
    void this.service.apply({ op: 'update', id: change.id, changes: { status: change.status } });
  }

  protected async clearSamples(): Promise<void> {
    await this.service.apply({ op: 'clearSamples' });
    this.confirmClear.set(false);
  }

  protected retry(): void {
    void this.service.load();
  }

  /** "N" opens a new ticket, unless the person is typing or a panel is open. */
  protected onKey(event: KeyboardEvent): void {
    if (event.key.toLowerCase() !== 'n' || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const target = event.target as HTMLElement | null;
    const typing =
      !!target &&
      (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable);
    if (typing || this.editing() !== undefined || this.teamOpen() || !this.board()) {
      return;
    }
    event.preventDefault();
    this.editing.set(null);
  }

  protected exportCsv(): void {
    const s = this.t();
    const header = [
      s.csv.number,
      s.csv.title,
      s.description,
      s.type,
      s.priority,
      s.status,
      s.assignee,
      s.reporter,
      s.csv.created,
      s.updated,
      s.csv.comments,
    ];
    const cell = (value: string | number): string => `"${String(value).replace(/"/g, '""')}"`;
    const rows = this.tickets().map((t) =>
      [
        t.number,
        t.title,
        t.description,
        s.types[t.type],
        s.priorities[t.priority],
        s.statuses[t.status],
        t.assignee,
        t.reporter,
        t.createdAt,
        t.updatedAt,
        t.comments.length,
      ]
        .map(cell)
        .join(','),
    );
    // The BOM makes Excel read accented names correctly
    const blob = new Blob(['﻿' + [header.join(','), ...rows].join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `tickets-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  // Monday 00:00 in the visitor's time zone
  private startOfWeek(): Date {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    return date;
  }
}
