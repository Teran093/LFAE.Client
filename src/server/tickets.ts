import { TicketBoard, TicketOp } from '../app/core/models/ticket';
import { applyTicketOp, createSampleBoard, isTicketBoard } from '../app/shared/utils/tickets';

/** The part of Cloudflare's KV binding this endpoint uses. */
interface KvStore {
  get(key: string, type: 'json'): Promise<unknown>;
  put(key: string, value: string): Promise<void>;
}

/** KV namespace bound as TICKETS in wrangler.jsonc. Without it the endpoint answers 503. */
export interface TicketsEnv {
  TICKETS?: KvStore;
}

const KEY = 'board';
const MAX_BODY = 64_000;

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      // Internal tool: keep it out of search engines
      'X-Robots-Tag': 'noindex',
    },
  });
}

async function readBoard(store: KvStore): Promise<TicketBoard> {
  const stored = await store.get(KEY, 'json');
  if (isTicketBoard(stored)) {
    return stored;
  }
  // First visit (or unreadable data): start with the sample board and save it
  const board = createSampleBoard(new Date(), () => crypto.randomUUID());
  await store.put(KEY, JSON.stringify(board));
  return board;
}

/**
 * GET returns the whole board; POST applies one change (TicketOp) to the latest stored board and
 * returns the result. The whole board is one KV value: fine for a small team's tracker.
 */
export async function handleTickets(request: Request, env: TicketsEnv): Promise<Response> {
  const store = env.TICKETS;
  if (!store) {
    return reply(503, { code: 'TICKETS_UNAVAILABLE', detail: 'No ticket store configured' });
  }
  if (request.method === 'GET') {
    return reply(200, await readBoard(store));
  }
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, POST' } });
  }
  // Only our own pages may change tickets
  if (request.headers.get('Origin') !== new URL(request.url).origin) {
    return reply(403, { code: 'FORBIDDEN', detail: 'Cross-site request' });
  }
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY) {
    return reply(413, { code: 'BAD_REQUEST', detail: 'Change too large' });
  }
  let op: TicketOp;
  try {
    op = (await request.json()) as TicketOp;
  } catch {
    return reply(400, { code: 'BAD_REQUEST', detail: 'Unreadable change' });
  }
  const result = applyTicketOp(await readBoard(store), op, new Date().toISOString(), () =>
    crypto.randomUUID(),
  );
  if ('error' in result) {
    return reply(422, { code: 'VALIDATION_ERROR', detail: result.error });
  }
  await store.put(KEY, JSON.stringify(result.board));
  return reply(200, result.board);
}
