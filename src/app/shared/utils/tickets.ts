/*
 * Ticket tracker rules shared by the page and the Worker endpoint (src/server/tickets.ts).
 * Pure functions, no I/O: the server applies each change to the latest stored board.
 */
import {
  Ticket,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TICKET_TYPES,
  TicketBoard,
  TicketChange,
  TicketChangeDraft,
  TicketCheck,
  TicketDraft,
  TicketOp,
} from '../../core/models/ticket';

/** Handled by the Worker in src/server.ts. Outside /api, which belongs to the Spring Boot API. */
export const TICKETS_ENDPOINT = '/tickets-api/board';

export const TICKET_LIMITS = {
  title: 200,
  description: 5000,
  comment: 2000,
  name: 60,
  team: 30,
  tickets: 2000,
  changes: 200,
  goal: 3000,
  /** Tickets added in one step (a pasted plan). */
  batch: 60,
  dependsOn: 20,
  checklist: 30,
  check: 300,
} as const;

/** Result of applying a change: the new board, or why it was refused. */
export type TicketOpResult = { board: TicketBoard } | { error: string };

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function oneOf<T extends string>(list: readonly T[], value: unknown): T | undefined {
  return list.find((item) => item === value);
}

/** Validates the fields of a change; returns undefined when any present field is invalid. */
function cleanDraft(input: Partial<TicketDraft>): Partial<TicketDraft> | undefined {
  const out: Partial<TicketDraft> = {};
  if (input.title !== undefined) {
    out.title = clean(input.title, TICKET_LIMITS.title);
    if (!out.title) {
      return undefined;
    }
  }
  if (input.description !== undefined) {
    out.description = clean(input.description, TICKET_LIMITS.description);
  }
  if (input.assignee !== undefined) {
    out.assignee = clean(input.assignee, TICKET_LIMITS.name);
  }
  if (input.reporter !== undefined) {
    out.reporter = clean(input.reporter, TICKET_LIMITS.name);
  }
  if (input.changeId !== undefined) {
    // '' leaves the change; linked() checks that the id exists
    out.changeId = typeof input.changeId === 'string' ? input.changeId : '';
  }
  if (input.dependsOn !== undefined) {
    if (!Array.isArray(input.dependsOn)) {
      return undefined;
    }
    out.dependsOn = [
      ...new Set(input.dependsOn.filter((id): id is string => typeof id === 'string')),
    ].slice(0, TICKET_LIMITS.dependsOn);
  }
  if (input.checklist !== undefined) {
    if (!Array.isArray(input.checklist)) {
      return undefined;
    }
    out.checklist = input.checklist
      .map((c: Partial<TicketCheck> | null) => ({
        text: clean(c?.text, TICKET_LIMITS.check),
        done: c?.done === true,
      }))
      .filter((c) => c.text)
      .slice(0, TICKET_LIMITS.checklist);
  }
  for (const [key, list] of [
    ['type', TICKET_TYPES],
    ['priority', TICKET_PRIORITIES],
    ['status', TICKET_STATUSES],
  ] as const) {
    if (input[key] !== undefined) {
      const value = oneOf<string>(list, input[key]);
      if (!value) {
        return undefined;
      }
      (out as Record<string, string>)[key] = value;
    }
  }
  return out;
}

function withStatus(ticket: Ticket, changes: Partial<TicketDraft>, now: string): Ticket {
  const next: Ticket = { ...ticket, ...changes, updatedAt: now };
  if (changes.status === 'Done' && ticket.status !== 'Done') {
    next.doneAt = now;
  } else if (changes.status && changes.status !== 'Done') {
    delete next.doneAt;
  }
  // "No change" and empty lists are stored as missing fields, like tickets made before Changes
  if (!next.changeId) {
    delete next.changeId;
  }
  if (!next.dependsOn?.length) {
    delete next.dependsOn;
  }
  if (!next.checklist?.length) {
    delete next.checklist;
  }
  return next;
}

function cleanChange(input: Partial<TicketChangeDraft>): Partial<TicketChangeDraft> | undefined {
  const out: Partial<TicketChangeDraft> = {};
  if (input.title !== undefined) {
    out.title = clean(input.title, TICKET_LIMITS.title);
    if (!out.title) {
      return undefined;
    }
  }
  if (input.goal !== undefined) {
    out.goal = clean(input.goal, TICKET_LIMITS.goal);
  }
  if (input.owner !== undefined) {
    out.owner = clean(input.owner, TICKET_LIMITS.name);
  }
  return out;
}

/** Drops broken links: an unknown change, or dependencies on itself or on missing tickets. */
function linked(
  draft: Partial<TicketDraft>,
  board: TicketBoard,
  selfId?: string,
): Partial<TicketDraft> {
  const out = { ...draft };
  if (out.changeId && !(board.changes ?? []).some((c) => c.id === out.changeId)) {
    out.changeId = '';
  }
  if (out.dependsOn) {
    const ids = new Set(board.tickets.map((t) => t.id));
    out.dependsOn = out.dependsOn.filter((id) => id !== selfId && ids.has(id));
  }
  return out;
}

/** Builds new tickets with consecutive numbers; null when any draft is invalid. */
function newTickets(
  board: TicketBoard,
  drafts: unknown,
  changeId: string | undefined,
  now: string,
  newId: () => string,
): Ticket[] | null {
  if (!Array.isArray(drafts) || drafts.length > TICKET_LIMITS.batch) {
    return null;
  }
  const tickets: Ticket[] = [];
  for (const [index, input] of (drafts as (Partial<TicketDraft> | null)[]).entries()) {
    const cleaned = cleanDraft(input ?? {});
    if (!cleaned?.title || !cleaned.type || !cleaned.priority || !cleaned.status) {
      return null;
    }
    const draft = linked(changeId === undefined ? cleaned : { ...cleaned, changeId }, board);
    tickets.push(
      withStatus(
        {
          id: newId(),
          number: board.nextNumber + index,
          title: cleaned.title,
          description: draft.description ?? '',
          type: cleaned.type,
          priority: cleaned.priority,
          status: 'Open',
          assignee: draft.assignee ?? '',
          reporter: draft.reporter ?? '',
          createdAt: now,
          updatedAt: now,
          comments: [],
          changeId: draft.changeId,
          dependsOn: draft.dependsOn,
          checklist: draft.checklist,
        },
        { status: cleaned.status },
        now,
      ),
    );
  }
  return tickets;
}

function withTickets(board: TicketBoard, tickets: Ticket[]): TicketOpResult {
  if (board.tickets.length + tickets.length > TICKET_LIMITS.tickets) {
    return { error: 'The tracker is full.' };
  }
  return {
    board: {
      ...board,
      tickets: [...board.tickets, ...tickets],
      nextNumber: board.nextNumber + tickets.length,
    },
  };
}

/** Removes tickets, and the dependencies other tickets had on them. */
function withoutTickets(board: TicketBoard, gone: (t: Ticket) => boolean): TicketBoard {
  const removed = new Set(board.tickets.filter(gone).map((t) => t.id));
  return {
    ...board,
    tickets: board.tickets
      .filter((t) => !removed.has(t.id))
      .map((t) => {
        if (!t.dependsOn?.some((id) => removed.has(id))) {
          return t;
        }
        const next: Ticket = { ...t, dependsOn: t.dependsOn.filter((id) => !removed.has(id)) };
        if (!next.dependsOn?.length) {
          delete next.dependsOn;
        }
        return next;
      }),
  };
}

/** Applies one change. `now` is an ISO date and `newId` makes unique ids (both from the caller). */
export function applyTicketOp(
  board: TicketBoard,
  op: TicketOp,
  now: string,
  newId: () => string,
): TicketOpResult {
  switch (op?.op) {
    case 'create': {
      const tickets = newTickets(board, [op.ticket], undefined, now, newId);
      return tickets
        ? withTickets(board, tickets)
        : { error: 'A ticket needs a title, type, priority and status.' };
    }
    case 'addTickets': {
      const tickets = newTickets(board, op.tickets, undefined, now, newId);
      return tickets
        ? withTickets(board, tickets)
        : { error: 'Every ticket needs a title, type, priority and status.' };
    }
    case 'update': {
      const cleaned = cleanDraft(op.changes ?? {});
      if (!cleaned) {
        return { error: 'Some fields are not valid.' };
      }
      const exists = board.tickets.some((t) => t.id === op.id);
      if (!exists) {
        return { error: 'This ticket no longer exists.' };
      }
      const changes = linked(cleaned, board, op.id);
      return {
        board: {
          ...board,
          tickets: board.tickets.map((t) => (t.id === op.id ? withStatus(t, changes, now) : t)),
        },
      };
    }
    case 'delete':
      return { board: withoutTickets(board, (t) => t.id === op.id) };
    case 'createChange': {
      const draft = cleanChange(op.change ?? {});
      const changes = board.changes ?? [];
      if (!draft?.title) {
        return { error: 'A change needs a title.' };
      }
      if (changes.length >= TICKET_LIMITS.changes) {
        return { error: 'There are too many changes.' };
      }
      const number = board.nextChangeNumber ?? changes.length + 1;
      const change: TicketChange = {
        id: newId(),
        number,
        title: draft.title,
        goal: draft.goal ?? '',
        owner: draft.owner ?? '',
        createdAt: now,
        updatedAt: now,
      };
      const withChange: TicketBoard = {
        ...board,
        changes: [...changes, change],
        nextChangeNumber: number + 1,
      };
      const tickets = newTickets(withChange, op.tickets ?? [], change.id, now, newId);
      return tickets
        ? withTickets(withChange, tickets)
        : { error: 'Every ticket needs a title, type, priority and status.' };
    }
    case 'updateChange': {
      const draft = cleanChange(op.changes ?? {});
      if (!draft) {
        return { error: 'Some fields are not valid.' };
      }
      if (!(board.changes ?? []).some((c) => c.id === op.id)) {
        return { error: 'This change no longer exists.' };
      }
      return {
        board: {
          ...board,
          changes: (board.changes ?? []).map((c) =>
            c.id === op.id ? { ...c, ...draft, updatedAt: now } : c,
          ),
        },
      };
    }
    case 'deleteChange': {
      const changes = (board.changes ?? []).filter((c) => c.id !== op.id);
      const inChange = (t: Ticket): boolean => t.changeId === op.id;
      if (op.deleteTickets) {
        return { board: { ...withoutTickets(board, inChange), changes } };
      }
      return {
        board: {
          ...board,
          changes,
          tickets: board.tickets.map((t) =>
            inChange(t) ? withStatus(t, { changeId: '' }, now) : t,
          ),
        },
      };
    }
    case 'comment': {
      const text = clean(op.text, TICKET_LIMITS.comment);
      const author = clean(op.author, TICKET_LIMITS.name);
      if (!text || !board.tickets.some((t) => t.id === op.id)) {
        return { error: 'The comment is empty or the ticket no longer exists.' };
      }
      const comment = { id: newId(), author, text, createdAt: now };
      return {
        board: {
          ...board,
          tickets: board.tickets.map((t) =>
            t.id === op.id ? { ...t, comments: [...t.comments, comment], updatedAt: now } : t,
          ),
        },
      };
    }
    case 'clearSamples':
      return { board: withoutTickets(board, (t) => !!t.sample) };
    case 'setTeam': {
      const team = [
        ...new Set((op.team ?? []).map((name) => clean(name, TICKET_LIMITS.name)).filter(Boolean)),
      ].slice(0, TICKET_LIMITS.team);
      const renames = op.renames ?? {};
      const rename = (name: string): string =>
        typeof renames[name] === 'string' ? clean(renames[name], TICKET_LIMITS.name) : name;
      return {
        board: {
          ...board,
          team,
          changes: board.changes?.map((c) => ({ ...c, owner: rename(c.owner) })),
          tickets: board.tickets.map((t) => ({
            ...t,
            assignee: rename(t.assignee),
            reporter: rename(t.reporter),
            comments: t.comments.map((c) => ({ ...c, author: rename(c.author) })),
          })),
        },
      };
    }
    default:
      return { error: 'Unknown change.' };
  }
}

/** True when the stored value has the board's shape (guards against corrupt data). */
export function isTicketBoard(value: unknown): value is TicketBoard {
  const board = value as TicketBoard | null;
  return (
    !!board &&
    Array.isArray(board.tickets) &&
    Array.isArray(board.team) &&
    typeof board.nextNumber === 'number' &&
    (board.changes === undefined || Array.isArray(board.changes))
  );
}

/** First-visit board: placeholder team members and sample tickets taken from the site's review. */
export function createSampleBoard(now: Date, newId: () => string): TicketBoard {
  const team = ['Team member 1', 'Team member 2', 'Team member 3'];
  const daysAgo = (days: number, hours = 0): string =>
    new Date(now.getTime() - (days * 24 + hours) * 3_600_000).toISOString();
  const samples: [TicketDraft, number, number?][] = [
    [
      {
        title: 'Navbar links have no visible focus style',
        description:
          'Keyboard users can barely see which link is focused on the navy navbar. .nav-link, .panel-link, .menu-link and .footer-link rely on the browser default outline.',
        type: 'Bug',
        priority: 'High',
        status: 'Open',
        assignee: team[0],
        reporter: team[1],
      },
      6,
    ],
    [
      {
        title: '/photos still shows the placeholder stub',
        description:
          'The old /photos route shows "photo-gallery-page works!" and has no heading. Remove the route or add a placeholder before launch.',
        type: 'Bug',
        priority: 'Urgent',
        status: 'Open',
        assignee: '',
        reporter: team[0],
      },
      1,
    ],
    [
      {
        title: 'Mobile menu scroll leaks to the page behind it',
        description:
          'The scrolling <dialog> has no overscroll-behavior: contain, so reaching the end of the menu scrolls the page underneath.',
        type: 'Bug',
        priority: 'Medium',
        status: 'In progress',
        assignee: team[1],
        reporter: team[2],
      },
      4,
    ],
    [
      {
        title: 'Weekday chips in Programs are 14px',
        description: 'The Immersion weekday chips use text-sm, under the 16px minimum for text.',
        type: 'Fix',
        priority: 'Low',
        status: 'Open',
        assignee: team[2],
        reporter: team[0],
      },
      5,
    ],
    [
      {
        title: 'Keep the churches country filter in the URL',
        description: 'So a filtered list can be shared and survives a page reload.',
        type: 'Feature',
        priority: 'Medium',
        status: 'Open',
        assignee: '',
        reporter: team[1],
      },
      3,
    ],
    [
      {
        title: 'Send a real test message from the contact form',
        description:
          'Verify the domain in Resend, then send one real message on the deployed site and check it arrives.',
        type: 'Other',
        priority: 'High',
        status: 'In review',
        assignee: team[0],
        reporter: team[2],
      },
      2,
    ],
    [
      {
        title: 'Name what the carousel buttons move',
        description: 'Previous and Next could say what they move, e.g. "Next event".',
        type: 'Feature',
        priority: 'Low',
        status: 'Open',
        assignee: team[2],
        reporter: team[1],
      },
      7,
    ],
    [
      {
        title: 'Rename Contact to Contact us',
        description: 'Heading, title, menus and footer now say Contact us, at /contact-us.',
        type: 'Fix',
        priority: 'Medium',
        status: 'Done',
        assignee: team[1],
        reporter: team[0],
      },
      3,
      3,
    ],
  ];
  // Each sample: the ticket, days since it was created and, for Done ones, hours since it was done
  const tickets: Ticket[] = samples.map(([draft, created, doneHours], index) => ({
    ...draft,
    id: newId(),
    number: index + 1,
    createdAt: daysAgo(created),
    updatedAt: doneHours === undefined ? daysAgo(created) : daysAgo(0, doneHours),
    ...(doneHours === undefined ? {} : { doneAt: daysAgo(0, doneHours) }),
    comments: [],
    sample: true,
  }));
  tickets[2].comments.push({
    id: newId(),
    author: team[1],
    text: 'Reproduced on an Android phone. Fix is one line in the menu styles.',
    createdAt: daysAgo(1, 3),
  });
  tickets[5].comments.push({
    id: newId(),
    author: team[2],
    text: 'Domain verified. Waiting for the test message to arrive.',
    createdAt: daysAgo(0, 5),
  });
  return { tickets, team, nextNumber: tickets.length + 1 };
}
