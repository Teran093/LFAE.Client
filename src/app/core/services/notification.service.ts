import { Service } from '@angular/core';
import { ERROR_I18N_KEYS } from '../errors/app-error';

/** Shows messages to the user. Currently only logs them, until a toast library is added. */
@Service()
export class NotificationService {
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
    // TODO: Show a toast from a real notification library instead of only logging.
    // No `alert()`: failed API calls must not pop browser dialogs for visitors.
    console.error(`[Notification]: ${message}`);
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
      'ERRORS.SERVER': 'Something went wrong on our side. Please try again later.',
      'ERRORS.UNAUTHORIZED': 'Please sign in to continue.',
      'ERRORS.FORBIDDEN': 'You do not have permission to do this.',
      'ERRORS.DATA_INTEGRITY_VIOLATION':
        'This change conflicts with existing data. Reload the page and try again.',
      'ERRORS.DEFAULT_LANGUAGE_MUST_BE_ACTIVE': 'The default language must be active.',
      'ERRORS.DEFAULT_LANGUAGE_REQUIRED':
        'There must always be a default language. Mark another one as default instead.',
      'ERRORS.EVENT_INVALID_TIME_ZONE': 'Choose a valid time zone for the event.',
      'ERRORS.EVENT_DEFAULT_TRANSLATION_REQUIRED':
        'Add the event name in the default language before saving.',
      'ERRORS.UNKNOWN_LANGUAGE': 'One of the languages is not available.',
      'ERRORS.UNKNOWN_COUNTRY': 'Choose a country from the list.',
      'ERRORS.BAD_REQUEST': 'The request could not be read. Reload the page and try again.',
      'ERRORS.CSRF_TOKEN_INVALID': 'Your session needs refreshing. Reload the page and try again.',
      'ERRORS.USER_EMAIL_TAKEN': 'Another user already has this email.',
      'ERRORS.EMAIL_MANAGED_BY_GOOGLE':
        "This user's email comes from their Google account and can't be changed here.",
      'ERRORS.OWNER_ROLE_IS_PERMANENT': "The owner role can't be taken away.",
      'ERRORS.CANNOT_DEACTIVATE_SELF': "You can't deactivate your own account.",
      'ERRORS.LAST_ACTIVE_OWNER': 'There must always be at least one active owner.',
    };
    return mockTranslations[key] || fallback || 'Unknown error';
  }
}
