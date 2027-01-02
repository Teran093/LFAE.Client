import { ApiEnv, handleApi } from './api-proxy';

const SITE = 'https://lifeforall-europe.org';
const API = 'https://api.example.run.app';
const SECRET = 'a-secret-of-at-least-32-characters';
const LIST = `${SITE}/api/churches`;

/** Cloudflare's KV, in memory. */
class FakeKv {
  public readonly entries = new Map<string, string>();
  public get = vi.fn(async (key: string) => this.entries.get(key) ?? null);
  public put = vi.fn(async (key: string, value: string) => {
    this.entries.set(key, value);
  });
}

describe('handleApi', () => {
  let kv: FakeKv;
  let env: ApiEnv;
  let background: Promise<unknown>[];
  let api: ReturnType<typeof vi.fn<(request: Request) => Promise<Response>>>;

  beforeEach(() => {
    kv = new FakeKv();
    env = { API_ORIGIN: API, API_WORKER_SECRET: SECRET, API_CACHE: kv };
    background = [];
    api = vi.fn(async () => Response.json([{ slug: 'porto' }]));
    vi.stubGlobal('fetch', api);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  /** Sends a request and waits for the work left running after the answer. */
  async function send(url: string, init: RequestInit = {}): Promise<Response> {
    const response = await handleApi(new Request(url, init), env, {
      waitUntil: (work) => background.push(work),
    });
    await Promise.all(background);
    return response;
  }

  describe('forwarding', () => {
    it('sends the request to the API with the path, query, method, body and cookies', async () => {
      await send(`${SITE}/api/dashboard/churches/1?lang=pt`, {
        method: 'PUT',
        body: '{"city":"Porto"}',
        headers: { Cookie: 'SESSION=abc', 'X-XSRF-TOKEN': 'token' },
      });

      const sent = api.mock.calls[0][0];
      expect(sent.url).toBe(`${API}/api/dashboard/churches/1?lang=pt`);
      expect(sent.method).toBe('PUT');
      expect(await sent.text()).toBe('{"city":"Porto"}');
      expect(sent.headers.get('Cookie')).toBe('SESSION=abc');
      expect(sent.headers.get('X-XSRF-TOKEN')).toBe('token');
    });

    it("replaces the visitor's own proxy headers with the Worker's", async () => {
      await send(`${SITE}/api/me`, {
        headers: {
          'X-LFAE-Worker-Secret': 'forged',
          'X-Forwarded-Host': 'evil.example',
          'X-Forwarded-Proto': 'http',
          'X-Forwarded-Port': '1234',
          'X-Forwarded-Prefix': '/evil',
          Forwarded: 'host=evil.example',
        },
      });

      const { headers } = api.mock.calls[0][0];
      expect(headers.get('X-LFAE-Worker-Secret')).toBe(SECRET);
      expect(headers.get('X-Forwarded-Host')).toBe('lifeforall-europe.org');
      expect(headers.get('X-Forwarded-Proto')).toBe('https');
      expect(headers.has('X-Forwarded-Port')).toBe(false);
      expect(headers.has('X-Forwarded-Prefix')).toBe(false);
      expect(headers.has('Forwarded')).toBe(false);
    });

    it('hands redirects and cookies to the browser (signing in with Google)', async () => {
      const headers = new Headers({ Location: 'https://accounts.google.com/x' });
      headers.append('Set-Cookie', 'SESSION=abc');
      headers.append('Set-Cookie', 'XSRF-TOKEN=def');
      api.mockResolvedValue(new Response(null, { status: 302, headers }));

      const response = await send(`${SITE}/api/oauth2/authorization/google`);

      expect(api.mock.calls[0][0].redirect).toBe('manual');
      expect(response.status).toBe(302);
      expect(response.headers.get('Location')).toBe('https://accounts.google.com/x');
      expect(response.headers.getSetCookie()).toEqual(['SESSION=abc', 'XSRF-TOKEN=def']);
    });

    it.each(['/api/internal/housekeeping', '/api/internal', '/api/%69nternal/housekeeping'])(
      'answers 404 to %s without asking the API',
      async (path) => {
        const response = await send(SITE + path, { method: 'POST' });

        expect(response.status).toBe(404);
        expect(api).not.toHaveBeenCalled();
      },
    );

    it('takes people back to the sign-in page when the API is down, as they open its address', async () => {
      const paths = ['/api/oauth2/authorization/google', '/api/login/oauth2/code/google?code=x'];
      for (const path of paths) {
        api.mockRejectedValueOnce(new TypeError('network'));
        const unreachable = await send(SITE + path);
        api.mockResolvedValueOnce(new Response('down', { status: 502 }));
        const failing = await send(SITE + path);

        for (const response of [unreachable, failing]) {
          expect(response.status).toBe(302);
          expect(response.headers.get('Location')).toBe(
            `${SITE}/dashboard/login?error=unavailable`,
          );
          expect(response.headers.get('Cache-Control')).toBe('no-store');
        }
      }
    });

    it('answers 503 when the API is not configured or cannot be reached', async () => {
      api.mockRejectedValue(new TypeError('network'));
      const unreachable = await send(LIST);
      env = { API_CACHE: kv };
      const notConfigured = await send(LIST);

      for (const response of [unreachable, notConfigured]) {
        expect(response.status).toBe(503);
        expect(await response.json()).toMatchObject({ code: 'BACKEND_UNAVAILABLE' });
      }
    });
  });

  describe('cache of public answers', () => {
    it('asks the API once for the same public answer', async () => {
      await send(LIST);
      const again = await send(LIST);

      expect(api).toHaveBeenCalledTimes(1);
      expect(await again.json()).toEqual([{ slug: 'porto' }]);
      expect(again.headers.get('Content-Type')).toContain('application/json');
    });

    it.each(['/api/events', '/api/events/conference-2027'])('keeps %s', async (path) => {
      await send(SITE + path);
      await send(SITE + path);

      expect(api).toHaveBeenCalledTimes(1);
    });

    it('never keeps cookies', async () => {
      api.mockImplementation(async () =>
        Response.json([], { headers: { 'Set-Cookie': 'XSRF-TOKEN=of-someone' } }),
      );
      await send(LIST);
      const again = await send(LIST);

      expect(again.headers.has('Set-Cookie')).toBe(false);
      expect(JSON.stringify([...kv.entries])).not.toContain('of-someone');
    });

    it.each([
      ['a private answer', `${SITE}/api/me`],
      ['the dashboard', `${SITE}/api/dashboard/churches`],
      ["the dashboard's events", `${SITE}/api/dashboard/events`],
      ['anything deeper than one event', `${SITE}/api/events/a/b`],
      // Any query would be one more copy: a bot could fill the cache with invented ones
      ['a query', `${LIST}?x=1`],
    ])('does not keep %s', async (_, url) => {
      await send(url);
      await send(url);

      expect(api).toHaveBeenCalledTimes(2);
      expect(kv.put).not.toHaveBeenCalled();
    });

    it('does not keep errors', async () => {
      api.mockImplementation(async () => Response.json({}, { status: 404 }));
      await send(`${LIST}/nowhere`);
      const again = await send(`${LIST}/nowhere`);

      expect(again.status).toBe(404);
      expect(api).toHaveBeenCalledTimes(2);
    });

    it('gives signed-in people the latest answer', async () => {
      await send(LIST);
      await send(LIST, { headers: { Cookie: 'a=1; SESSION=abc' } });

      expect(api).toHaveBeenCalledTimes(2);
    });

    it('forgets every answer after a change in the dashboard', async () => {
      await send(LIST);
      await send(`${LIST}/porto`);
      await send(`${SITE}/api/dashboard/churches/1`, { method: 'DELETE' });
      await send(LIST);
      await send(`${LIST}/porto`);

      expect(api).toHaveBeenCalledTimes(5);
    });

    it('does not bring back an answer read before the change', async () => {
      let answerRead: (response: Response) => void = () => undefined;
      api.mockReturnValueOnce(new Promise((resolve) => (answerRead = resolve)));
      const slowRead = send(LIST);
      await vi.waitFor(() => expect(api).toHaveBeenCalledTimes(1));
      await send(`${SITE}/api/dashboard/churches/1`, { method: 'DELETE' });
      answerRead(Response.json([{ slug: 'old' }]));
      await slowRead;

      expect(await (await send(LIST)).json()).toEqual([{ slug: 'porto' }]);
    });

    it.each([
      ['a refused change', '/api/dashboard/churches/1', 409],
      ['signing out', '/api/logout', 204],
      ['a change to a user', '/api/dashboard/users/1', 200],
    ])('keeps the answers after %s', async (_, path, status) => {
      await send(LIST);
      api.mockImplementation(async () => new Response(null, { status }));
      await send(SITE + path, { method: 'POST' });
      await send(LIST);

      expect(api).toHaveBeenCalledTimes(2);
    });

    it('forgets the answers when a change may have been saved, but its answer was lost', async () => {
      await send(LIST);
      api.mockRejectedValueOnce(new TypeError('network'));
      await send(`${SITE}/api/dashboard/churches/1`, { method: 'DELETE' });
      await send(LIST);

      expect(api).toHaveBeenCalledTimes(3);
    });

    it('tries again when KV refuses to forget (one write per second)', async () => {
      await send(LIST);
      vi.useFakeTimers();
      kv.put.mockRejectedValueOnce(new Error('429'));
      const change = send(`${SITE}/api/dashboard/churches/1`, { method: 'DELETE' });
      await vi.advanceTimersByTimeAsync(5000);
      await change;
      vi.useRealTimers();
      await send(LIST);

      expect(api).toHaveBeenCalledTimes(3);
    });

    it('still answers without KV, or when it fails', async () => {
      kv.get.mockRejectedValue(new Error('daily limit'));
      kv.put.mockRejectedValue(new Error('daily limit'));
      const failing = await send(LIST);
      env = { API_ORIGIN: API, API_WORKER_SECRET: SECRET };
      const without = await send(LIST);

      expect(failing.status).toBe(200);
      expect(without.status).toBe(200);
    });
  });
});
