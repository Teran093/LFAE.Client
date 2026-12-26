import {
  FetchBackend,
  HttpBackend,
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { REQUEST, REQUEST_CONTEXT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { errorInterceptor } from '../app/core/interceptors/error.interceptor';
import { SsrApiBackend, SsrContext } from './ssr-api-backend';

const SITE = 'https://lifeforall-europe.org';

describe('SsrApiBackend', () => {
  const network = { handle: vi.fn(() => of()) };

  function client(context: SsrContext | null): HttpClient {
    network.handle.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        { provide: FetchBackend, useValue: network },
        { provide: HttpBackend, useClass: SsrApiBackend },
        { provide: REQUEST, useValue: new Request(`${SITE}/churches`) },
        { provide: REQUEST_CONTEXT, useValue: context },
      ],
    });
    return TestBed.inject(HttpClient);
  }

  it('gets API answers from the Worker, without going through the network', async () => {
    const api = vi.fn(async (_: Request) => Response.json([{ slug: 'porto' }]));

    const answer = await firstValueFrom(client({ api }).get(`${SITE}/api/churches`));

    expect(answer).toEqual([{ slug: 'porto' }]);
    expect(api.mock.calls[0][0].url).toBe(`${SITE}/api/churches`);
    expect(network.handle).not.toHaveBeenCalled();
  });

  it('turns an error answer into the same AppError as in the browser', async () => {
    const api = async (): Promise<Response> =>
      Response.json({ code: 'RESOURCE_NOT_FOUND', detail: 'No church' }, { status: 404 });

    const answer = firstValueFrom(client({ api }).get(`${SITE}/api/churches/x`));

    await expect(answer).rejects.toMatchObject({ code: 'RESOURCE_NOT_FOUND', httpStatus: 404 });
  });

  it('leaves everything else to the network, and the API too under ng serve', () => {
    const api = vi.fn(async (_: Request) => Response.json([]));
    client({ api }).get('https://other.example/api/churches').subscribe();
    expect(network.handle).toHaveBeenCalledTimes(1);
    expect(api).not.toHaveBeenCalled();

    TestBed.resetTestingModule();
    client(null).get(`${SITE}/api/churches`).subscribe();
    expect(network.handle).toHaveBeenCalledTimes(1);
  });
});
