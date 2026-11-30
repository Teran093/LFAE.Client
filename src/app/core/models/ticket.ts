/** Kinds of work a ticket can describe. */
export const TICKET_TYPES = ['Feature', 'Bug', 'Fix', 'Other'] as const;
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
}

/** Fields a person can set on a ticket. */
export type TicketDraft = Pick<
  Ticket,
  'title' | 'description' | 'type' | 'priority' | 'status' | 'assignee' | 'reporter'
>;

/** Everything the tracker stores, as one document. */
export interface TicketBoard {
  tickets: Ticket[];
  team: string[];
  nextNumber: number;
}

/** Changes sent to the server, which applies them to the latest board. */
export type TicketOp =
  | { op: 'create'; ticket: TicketDraft }
  | { op: 'update'; id: string; changes: Partial<TicketDraft> }
  | { op: 'delete'; id: string }
  | { op: 'comment'; id: string; author: string; text: string }
  | { op: 'clearSamples' }
  /** `renames` maps old names to new ones, so tickets follow a renamed member. */
  | { op: 'setTeam'; team: string[]; renames: Record<string, string> };
