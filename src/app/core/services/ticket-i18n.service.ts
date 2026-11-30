import { computed, Service, signal } from '@angular/core';
import {
  TICKET_LANGS,
  TICKET_LOCALES,
  TICKET_STRINGS,
  TicketLang,
} from '../../dashboard/pages/tickets-page/ticket-strings';

const KEY = 'tickets.lang';

/** Interface language of the ticket tracker (English, Spanish or Portuguese), remembered per browser. */
@Service()
export class TicketI18nService {
  public readonly lang = signal<TicketLang>('en');
  /** Texts in the current language. */
  public readonly t = computed(() => TICKET_STRINGS[this.lang()]);

  private readonly dateFormat = computed(
    () =>
      new Intl.DateTimeFormat(TICKET_LOCALES[this.lang()], {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
  );

  /** Browser only: the saved choice, else the browser's language, else English. */
  public restore(): void {
    let saved = '';
    try {
      saved = localStorage.getItem(KEY) ?? '';
    } catch {
      // Storage blocked: fall back to the browser language
    }
    const browser = navigator.language.slice(0, 2);
    this.lang.set(this.valid(saved) ?? this.valid(browser) ?? 'en');
  }

  public setLang(value: string): void {
    const lang = this.valid(value) ?? 'en';
    this.lang.set(lang);
    try {
      localStorage.setItem(KEY, lang);
    } catch {
      // The choice just isn't remembered
    }
  }

  /** Formats an ISO date in the current language. */
  public date(iso: string): string {
    return this.dateFormat().format(new Date(iso));
  }

  private valid(value: string): TicketLang | undefined {
    return TICKET_LANGS.find((lang) => lang === value);
  }
}
