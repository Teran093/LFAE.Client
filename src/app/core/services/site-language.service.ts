import { Service, signal } from '@angular/core';

/** A language the public site will be offered in. */
export interface SiteLanguage {
  code: string;
  /** The language's own name, so each visitor recognizes theirs. */
  name: string;
}

// TODO: review the architecture of this service (temporary, built during the site migration)
/**
 * The language picked in the navbar, mobile menu and footer.
 * TODO: i18n — there is no translation system yet, so choosing a language changes nothing else.
 */
@Service()
export class SiteLanguageService {
  public readonly languages: SiteLanguage[] = [
    { code: 'en', name: 'English' },
    { code: 'pt', name: 'Português' },
    { code: 'es', name: 'Español' },
    { code: 'fr', name: 'Français' },
    { code: 'de', name: 'Deutsch' },
    { code: 'it', name: 'Italiano' },
  ];
  public readonly current = signal('en');
}
