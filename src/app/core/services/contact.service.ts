import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { CONTACT_ENDPOINT } from '../../shared/utils/contact';

/** The fields the contact form posts (names match what the endpoint reads). */
export interface ContactMessage {
  name: string;
  email: string;
  language: string;
  church: string;
  message: string;
  consent: boolean;
  website: string;
  token: string;
}

// TODO: review the architecture of this service (temporary, built during the site migration)
/**
 * Sends the contact form to this site's own Worker (CONTACT_ENDPOINT), not to the backend API,
 * so it doesn't depend on API_BASE_URL. Failures arrive as AppError (errorInterceptor).
 */
@Service()
export class ContactService {
  private readonly http = inject(HttpClient);

  public send(message: ContactMessage): Observable<unknown> {
    const body = new FormData();
    body.set('name', message.name);
    body.set('email', message.email);
    body.set('language', message.language);
    body.set('church', message.church);
    body.set('message', message.message);
    body.set('consent', String(message.consent));
    body.set('website', message.website);
    body.set('cf-turnstile-response', message.token);
    return this.http.post(CONTACT_ENDPOINT, body, {
      headers: new HttpHeaders({ Accept: 'application/json' }),
    });
  }
}
