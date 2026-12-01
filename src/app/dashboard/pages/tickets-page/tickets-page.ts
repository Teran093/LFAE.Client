import { afterNextRender, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  Ticket,
  TicketChange,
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
import { ChangeList } from './components/change-list';
import { ChangeDetail } from './components/change-detail';
import { ChangeDialog } from './components/change-dialog';

type Theme = 'system' | 'light' | 'dark';
type View = 'board' | 'list';
type Section = 'tickets' | 'changes';

const POLL_MS = 30_000;

function changeTitle(change: TicketChange | undefined, label: (n: number) => string): string {
  return change ? `${label(change.number)} ${change.title}` : '';
}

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

/**
 * Internal tracker where the team logs and follows feature requests, bugs and fixes, and plans
 * bigger changes as groups of tickets.
 */
@Component({
  imports: [
    NgOptimizedImage,
    RouterLink,
    TicketBoard,
    TicketList,
    TicketDialog,
    TeamDialog,
    ChangeList,
    ChangeDetail,
    ChangeDialog,
  ],
  selector: 'app-tickets-page',
  templateUrl: './tickets-page.html',
  host: {
    class: 'tk flex h-full flex-col',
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
  protected readonly changes = this.service.changes;

  protected section = signal<Section>('tickets');
  protected view = signal<View>('board');
  protected theme = signal<Theme>('system');

  protected search = signal('');
  protected typeFilter = signal('');
  protected priorityFilter = signal('');
  protected assigneeFilter = signal('');
  protected statusFilter = signal('');
  /** '' for every ticket, '-' for tickets outside any change, else a change id. */
  protected changeFilter = signal('');

  /** Ticket open in the side sheet: null for a new one, undefined when closed. */
  protected editing = signal<Ticket | null | undefined>(undefined);
  /** Change a new ticket starts in, when it's added from a change's page. */
  protected newTicketChange = signal('');
  /** Change open in the Changes section; null shows the list of changes. */
  protected openChangeId = signal<string | null>(null);
  protected openChange = computed(() => {
    const id = this.openChangeId();
    return id ? (this.service.changeById().get(id) ?? null) : null;
  });
  /** Change side sheet: null change creates one, undefined when closed. */
  protected changeSheet = signal<{ change: TicketChange | null; mode: 'edit' | 'add' } | undefined>(
    undefined,
  );
  protected teamOpen = signal(false);
  protected confirmClear = signal(false);

  protected filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const assignee = this.assigneeFilter();
    const change = this.changeFilter();
    return this.tickets().filter(
      (t) =>
        (!this.typeFilter() || t.type === this.typeFilter()) &&
        (!this.priorityFilter() || t.priority === this.priorityFilter()) &&
        (!this.statusFilter() || t.status === this.statusFilter()) &&
        (!assignee || (assignee === '-' ? !t.assignee : t.assignee === assignee)) &&
        (!change || (change === '-' ? !t.changeId : t.changeId === change)) &&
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
        this.statusFilter() ||
        this.changeFilter()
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
      this.service.restoreMe();
      this.view.set(readPref('tickets.view') === 'list' ? 'list' : 'board');
      this.section.set(readPref('tickets.section') === 'changes' ? 'changes' : 'tickets');
      const theme = readPref('tickets.theme');
      this.theme.set(theme === 'light' || theme === 'dark' ? theme : 'system');
      void this.service.load();
      // Keep everyone's board in sync without a manual refresh
      const timer = setInterval(() => {
        const sheetOpen = this.editing() !== undefined || this.changeSheet() !== undefined;
        if (document.visibilityState === 'visible' && !sheetOpen) {
          void this.service.load();
        }
      }, POLL_MS);
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected setView(view: View): void {
    this.view.set(view);
    writePref('tickets.view', view);
  }

  protected setSection(section: Section): void {
    this.section.set(section);
    writePref('tickets.section', section);
  }

  /** New ticket; inside an open change it starts in that change. */
  protected newTicket(): void {
    this.newTicketChange.set(this.section() === 'changes' ? (this.openChangeId() ?? '') : '');
    this.editing.set(null);
  }

  protected openTicket(ticket: Ticket): void {
    this.newTicketChange.set('');
    this.editing.set(ticket);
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
    this.changeFilter.set('');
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
    const panelOpen =
      this.editing() !== undefined || this.changeSheet() !== undefined || this.teamOpen();
    if (typing || panelOpen || !this.board()) {
      return;
    }
    event.preventDefault();
    this.newTicket();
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
      s.change,
      s.dependsOn,
      s.csv.created,
      s.updated,
      s.csv.comments,
    ];
    const cell = (value: string | number): string => `"${String(value).replace(/"/g, '""')}"`;
    const changeById = this.service.changeById();
    const ticketById = this.service.ticketById();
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
        t.changeId ? changeTitle(changeById.get(t.changeId), s.changeNumber) : '',
        (t.dependsOn ?? []).map((id) => `#${ticketById.get(id)?.number ?? '?'}`).join(' '),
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
