import { inject, PLATFORM_ID, Service } from '@angular/core';
import { ERROR_I18N_KEYS } from '../errors/app-error';
import { isPlatformBrowser } from '@angular/common';

/** Shows messages to the user. Currently uses `alert`, until a toast library is added. */
@Service()
export class NotificationService {
  private readonly platformId = inject(PLATFORM_ID);

  /** Shows the translated message for an error code, or `fallbackMessage` if it has none. */
  public showErrorByCode(errorCode: string, fallbackMessage?: string): void {
    const i18nKey = ERROR_I18N_KEYS[errorCode] || 'ERRORS.UNKNOWN';
    // TODO: Integrate with a real i18n library (Transloco, ngx-translate, etc.) to fetch the translated message.
    const translatedMessage = this.translateKey(i18nKey, fallbackMessage);

    this.displayToast(translatedMessage);
  }

  public showError(message: string): void {
    this.displayToast(message);
  }

  private displayToast(message: string): void {
    // `alert` doesn't exist on the server (SSR), so only log there
    if (!isPlatformBrowser(this.platformId)) {
      console.error(`[Notificación]: ${message}`);
      return;
    }

    // TODO: Replace this with a real toast/notification library (e.g., Angular Material Snackbar, ngx-toastr, etc.)
    alert(`[Notificación]: ${message}`);
  }

  private translateKey(key: string, fallback?: string): string {
    // Simplified translation mechanism for demonstration purposes.
    // TODO: fetch translations from a proper i18n library or service.
    const mockTranslations: Record<string, string> = {
      'ERRORS.UNKNOWN': 'An unexpected error occurred.',
      'ERRORS.NETWORK': 'No connection to the server. Please check your internet connection.',
      'ERRORS.NOT_FOUND': 'The requested resource does not exist.',
      'ERRORS.EVENT_INVALID_DATES': 'The end date cannot be earlier than the start date.',
      'ERRORS.VALIDATION': 'Please review the entered data.',
      'ERRORS.BACKEND_UNAVAILABLE': 'This feature is not available yet.',
    };
    return mockTranslations[key] || fallback || 'Unknown error';
  }
}
