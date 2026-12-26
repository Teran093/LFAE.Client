import {
  FetchBackend,
  HttpBackend,
  HttpErrorResponse,
  HttpEvent,
  HttpHeaders,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { inject, Injectable, REQUEST, REQUEST_CONTEXT } from '@angular/core';
import { from, Observable } from 'rxjs';

/** What server.ts gives Angular to render a page. */
export interface SsrContext {
  /** Answers a request to /api/** (handleApi). */
  api(request: Request): Promise<Response>;
}

/**
 * Sends the API requests made while rendering a page straight to the Worker's own code. The page asks
 * for the site's own address, and a Worker can't call itself through the network. Everything else,
 * and every request under `ng serve` (no Worker there), goes through the network as usual.
 */
@Injectable()
export class SsrApiBackend implements HttpBackend {
  private readonly network = inject(FetchBackend);
  private readonly page = inject(REQUEST, { optional: true });
  private readonly context = inject(REQUEST_CONTEXT, { optional: true }) as SsrContext | null;

  public handle(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    if (!this.context || !this.page || request.method !== 'GET') {
      return this.network.handle(request);
    }
    const url = new URL(request.urlWithParams, this.page.url);
    const isOurApi =
      url.origin === new URL(this.page.url).origin && url.pathname.startsWith('/api/');
    return isOurApi ? from(this.ask(url, this.context)) : this.network.handle(request);
  }

  private async ask(url: URL, context: SsrContext): Promise<HttpResponse<unknown>> {
    const response = await context.api(new Request(url));
    const text = await response.text();
    const answer = {
      headers: new HttpHeaders(response.headers),
      status: response.status,
      statusText: response.statusText,
      url: url.href,
    };
    let body: unknown;
    try {
      body = text ? JSON.parse(text) : null;
    } catch (error) {
      throw new HttpErrorResponse({ ...answer, error: { error, text } });
    }
    if (!response.ok) {
      throw new HttpErrorResponse({ ...answer, error: body });
    }
    return new HttpResponse({ ...answer, body });
  }
}
