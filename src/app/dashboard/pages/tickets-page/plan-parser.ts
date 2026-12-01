import {
  TICKET_PRIORITIES,
  TICKET_TYPES,
  TicketPriority,
  TicketType,
} from '../../../core/models/ticket';
import { TICKET_LANGS, TICKET_STRINGS } from './ticket-strings';

/** One ticket read from a pasted plan. */
export interface PlannedTicket {
  title: string;
  type: TicketType;
  priority: TicketPriority;
}

const HEADER_TITLES = new Set(['title', 'título', 'titulo']);

/** Finds a stored value from its English name or its label in any tracker language. */
function match<T extends string>(
  values: readonly T[],
  labels: (lang: (typeof TICKET_LANGS)[number]) => Record<T, string>,
  cell: string | undefined,
): T | undefined {
  const wanted = (cell ?? '').trim().toLowerCase();
  if (!wanted) {
    return undefined;
  }
  return values.find(
    (value) =>
      value.toLowerCase() === wanted ||
      TICKET_LANGS.some((lang) => labels(lang)[value].toLowerCase() === wanted),
  );
}

/**
 * Reads one ticket per line: "Title", or "Title | Type | Priority". Tabs work too, so a table
 * copied from a document or spreadsheet pastes as is. Header and divider rows are skipped.
 */
export function parsePlan(
  text: string,
  defaults: { type: TicketType; priority: TicketPriority },
): PlannedTicket[] {
  return text
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        // Markdown tables wrap rows in pipes; lists start with "-", "*" or "1."
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .replace(/^(?:[-*•]|\d+[.)])\s+/, '')
        .split(/\t|\s\|\s|\|/)
        .map((cell) => cell.trim()),
    )
    .filter(([title]) => !!title && !/^[-:\s|]+$/.test(title))
    .filter(([title]) => !HEADER_TITLES.has(title.toLowerCase()))
    .map(([title, type, priority]) => ({
      title,
      type: match(TICKET_TYPES, (l) => TICKET_STRINGS[l].types, type) ?? defaults.type,
      priority:
        match(TICKET_PRIORITIES, (l) => TICKET_STRINGS[l].priorities, priority) ??
        defaults.priority,
    }));
}
