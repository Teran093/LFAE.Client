import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AppError } from '../errors/app-error';

/**
 * Origin prepended to `/api/...` paths. `''` keeps URLs relative (the dev
 * proxy or the Worker sends them on);
 * `null` means no backend is available, so services must not send requests.
 */
export const API_BASE_URL = new InjectionToken<string | null>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => environment.apiBaseUrl,
});

/** Error returned by write methods when API_BASE_URL is `null`. */
export function backendUnavailableError(): AppError {
  return new AppError('No backend is available', 'BACKEND_UNAVAILABLE');
}
