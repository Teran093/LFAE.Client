/** Kinds of work a ticket can describe. "Task" is work that isn't a new feature. */
export const TICKET_TYPES = ['Feature', 'Task', 'Bug', 'Fix', 'Other'] as const;
export type TicketType = (typeof TICKET_TYPES)[number];

/** Ordered from least to most urgent. */
export const TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

/** Board columns, in workflow order. */
export const TICKET_STATUSES = ['Open', 'In progress', 'In review', 'Done'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

/** A comment on a ticket. Dates are ISO strings set by the server. */
export interface TicketComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

/** One line of a ticket's "Done when" list: tells whoever picks it up when to stop. */
export interface TicketCheck {
  text: string;
  done: boolean;
}

/** One request, bug or fix in the internal tracker. */
export interface Ticket {
  id: string;
  /** Short human number shown as "#12". */
  number: number;
  title: string;
  description: string;
  type: TicketType;
  priority: TicketPriority;
  status: TicketStatus;
  /** Team member name, or '' when nobody is assigned. */
  assignee: string;
  reporter: string;
  createdAt: string;
  updatedAt: string;
  /** When the ticket last moved to Done; used for "done this week". */
  doneAt?: string;
  comments: TicketComment[];
  /** Sample tickets can be removed in one click. */
  sample?: boolean;
  // The fields below came with Changes; tickets saved before them don't have them
  /** The change (bigger project) this ticket belongs to. */
  changeId?: string;
  /** Ids of the tickets that must be done first. */
  dependsOn?: string[];
  /** "Done when" list. */
  checklist?: TicketCheck[];
}

/** Fields a person can set on a ticket. */
export type TicketDraft = Pick<
  Ticket,
  | 'title'
  | 'description'
  | 'type'
  | 'priority'
  | 'status'
  | 'assignee'
  | 'reporter'
  | 'changeId'
  | 'dependsOn'
  | 'checklist'
>;

/** A bigger piece of work (a project) split into several tickets. */
export interface TicketChange {
  id: string;
  /** Short human number shown as "C3". */
  number: number;
  title: string;
  /** What the whole change achieves. */
  goal: string;
  /** Team member who follows the change, or ''. */
  owner: string;
  createdAt: string;
  updatedAt: string;
}

/** Progress of a change, worked out from its tickets. */
export type ChangeStatus = 'planned' | 'active' | 'done';

/** Fields a person can set on a change. */
export type TicketChangeDraft = Pick<TicketChange, 'title' | 'goal' | 'owner'>;

/** Everything the tracker stores, as one document. */
export interface TicketBoard {
  tickets: Ticket[];
  team: string[];
  nextNumber: number;
  /** Missing on boards saved before Changes existed. */
  changes?: TicketChange[];
  nextChangeNumber?: number;
}

/** Changes sent to the server, which applies them to the latest board. */
export type TicketOp =
  | { op: 'create'; ticket: TicketDraft }
  | { op: 'update'; id: string; changes: Partial<TicketDraft> }
  | { op: 'delete'; id: string }
  | { op: 'comment'; id: string; author: string; text: string }
  | { op: 'clearSamples' }
  /** `renames` maps old names to new ones, so tickets follow a renamed member. */
  | { op: 'setTeam'; team: string[]; renames: Record<string, string> }
  /** Creates a change, optionally with its first tickets, in one step. */
  | { op: 'createChange'; change: TicketChangeDraft; tickets?: TicketDraft[] }
  | { op: 'updateChange'; id: string; changes: Partial<TicketChangeDraft> }
  /** Adds several tickets at once, e.g. pasted from a plan. */
  | { op: 'addTickets'; tickets: TicketDraft[] }
  /** Without `deleteTickets`, the change's tickets stay on the board without a change. */
  | { op: 'deleteChange'; id: string; deleteTickets?: boolean };
