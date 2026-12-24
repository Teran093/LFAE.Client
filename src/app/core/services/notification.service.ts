import { Service, signal } from '@angular/core';
import { ERROR_I18N_KEYS } from '../errors/app-error';

/** A success closes itself after a few seconds; an error stays until the person closes it. */
export type ToastKind = 'success' | 'error';

/** One message on screen. */
export interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
}

/** At most this many on screen: a new one pushes out the oldest. */
const MAX_TOASTS = 3;

/** Shows short messages (toasts) about what just happened. `app-toaster` draws them. */
@Service()
export class NotificationService {
  private nextId = 0;
  private readonly list = signal<Toast[]>([]);

  /** The messages on screen, oldest first. */
  public readonly toasts = this.list.asReadonly();

  /** Confirms that something worked ("Ana's changes were saved."). */
  public success(text: string): void {
    this.add('success', text);
  }

  /** Shows the translated message for an error code, or `fallbackMessage` if it has none. */
  public showErrorByCode(errorCode: string, fallbackMessage?: string): void {
    const i18nKey = ERROR_I18N_KEYS[errorCode] || 'ERRORS.UNKNOWN';
    // TODO: Integrate with a real i18n library (Transloco, ngx-translate, etc.) to fetch the translated message.
    this.add('error', this.translateKey(i18nKey, fallbackMessage));
  }

  public showError(message: string): void {
    this.add('error', message);
  }

  public dismiss(id: number): void {
    this.list.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }

  // No `alert()`: failed API calls must not pop browser dialogs for visitors.
  // TODO: add app-toaster to the public layout too; until then its errors are only logged.
  private add(kind: ToastKind, text: string): void {
    const toast: Toast = { id: this.nextId++, kind, text };
    this.list.update((toasts) => [...toasts, toast].slice(-MAX_TOASTS));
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
      'ERRORS.UNKNOWN_COUNTRY_CODE': 'Choose a country from the list.',
      'ERRORS.COUNTRY_EXISTS': 'This country has already been added.',
      'ERRORS.COUNTRY_NAME_REQUIRED':
        "Add the country's name in the default language before saving.",
      'ERRORS.COUNTRY_NAME_TAKEN': 'Another country already has this name in the same language.',
      'ERRORS.COUNTRY_IN_USE':
        "This country can't be deleted: it still has churches, perhaps in the trash.",
      'ERRORS.DUPLICATE_LANGUAGE': 'Each language can only appear once.',
    };
    return mockTranslations[key] || fallback || 'Unknown error';
  }
}
