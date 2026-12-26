import {
  afterNextRender,
  computed,
  Component,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import {
  email,
  form,
  FormField,
  maxLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../../../core/errors/app-error';
import { ChurchService } from '../../../../../core/services/church.service';
import { ContactService } from '../../../../../core/services/contact.service';
import { SiteLanguageService } from '../../../../../core/services/site-language.service';
import { CONTACT_ERROR_CODES, CONTACT_LIMITS } from '../../../../../shared/utils/contact';
import { notBlank } from '../../../../../shared/utils/form-validators';
import { environment } from '../../../../../../environments/environment';
import { CONTACT_EMAIL } from '../../../../layout/site-links';
import { Button } from '../../../../../shared/components/button/button';

/** What the visitor fills in. `website` is the honeypot: people never see it. */
interface ContactModel {
  name: string;
  email: string;
  language: string;
  church: string;
  message: string;
  consent: boolean;
  website: string;
}

/** Where the form is after a submit. */
type SendStatus = 'idle' | 'sending' | 'sent' | 'unavailable' | 'captcha' | 'failed';

/** The part of the Turnstile script's API this form uses. */
interface TurnstileApi {
  render(element: HTMLElement, options: Record<string, unknown>): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

const EMPTY: ContactModel = {
  name: '',
  email: '',
  language: 'en',
  church: '',
  message: '',
  consent: false,
  website: '',
};

const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/** The contact form: validation, Cloudflare Turnstile and sending, with accessible errors. */
@Component({
  imports: [FormField, RouterLink, Button],
  selector: 'app-contact-form',
  templateUrl: './contact-form.html',
  host: { class: 'block' },
})
export class ContactForm {
  private readonly contact = inject(ContactService);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly turnstileHost = viewChild<ElementRef<HTMLElement>>('turnstile');
  private readonly summary = viewChild<ElementRef<HTMLElement>>('summary');
  private turnstile?: TurnstileApi;
  private widgetId?: string;
  private turnstileStarted = false;

  protected readonly languages = inject(SiteLanguageService).languages;
  protected readonly churches = inject(ChurchService).list;
  protected readonly email = CONTACT_EMAIL;
  protected readonly model = signal<ContactModel>({ ...EMPTY });
  protected readonly status = signal<SendStatus>('idle');
  /** True after a submit with errors: shows the summary at the top. */
  protected readonly showSummary = signal(false);
  private readonly token = signal('');

  // TODO: i18n (messages)
  protected readonly contactForm = form(this.model, (path) => {
    required(path.name, { message: 'Enter your name.' });
    notBlank(path.name, 'Enter your name.');
    maxLength(path.name, CONTACT_LIMITS.name, {
      message: `Use at most ${CONTACT_LIMITS.name} characters.`,
    });
    required(path.email, { message: 'Enter your email address.' });
    email(path.email, {
      message: 'Enter a valid email address, for example name@example.com.',
    });
    required(path.message, { message: 'Write your message.' });
    notBlank(path.message, 'Write your message.');
    maxLength(path.message, CONTACT_LIMITS.message, {
      message: `Use at most ${CONTACT_LIMITS.message} characters.`,
    });
    validate(path.consent, ({ value }) =>
      value() ? undefined : { kind: 'consent', message: 'To send, accept the privacy policy.' },
    );
  });

  /** First error of each invalid field, in form order, for the summary at the top. */
  protected readonly errorList = computed(() => {
    const fields = [
      { id: 'contact-name', state: this.contactForm.name() },
      { id: 'contact-email', state: this.contactForm.email() },
      { id: 'contact-message', state: this.contactForm.message() },
      { id: 'contact-consent', state: this.contactForm.consent() },
    ];
    return fields
      .filter((field) => field.state.errors().length)
      .map((field) => ({ id: field.id, message: field.state.errors()[0].message ?? '' }));
  });

  constructor() {
    // Coming from a church (/contact-us?church=gijon), the form opens with that church chosen
    const slug = inject(ActivatedRoute).snapshot.queryParamMap.get('church');
    if (slug) {
      this.chooseOnceLoaded(slug);
    }
    // Leaving the page must not leave the widget (and its timers) behind
    inject(DestroyRef).onDestroy(() => {
      if (this.turnstile && this.widgetId) {
        this.turnstile.remove(this.widgetId);
      }
    });
  }

  /**
   * Turnstile loads only when the visitor first moves into the form, so just opening the page
   * sends nothing to Cloudflare (the privacy policy says so). Focus events only happen in the
   * browser, so this never runs during SSR.
   */
  protected startTurnstileOnce(): void {
    if (!this.turnstileStarted) {
      this.turnstileStarted = true;
      void this.startTurnstile();
    }
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.status.set('idle');
    const valid = await submit(this.contactForm, async () => {
      this.showSummary.set(false);
      await this.send();
      return undefined;
    });
    if (!valid) {
      this.showSummary.set(true);
      // Move focus to the summary so screen readers and keyboard users find the errors
      afterNextRender(() => this.summary()?.nativeElement.focus(), { injector: this.injector });
    }
  }

  /** Focus the field named in the error summary (its link points to the field's id). */
  protected focusField(event: Event, id: string): void {
    event.preventDefault();
    this.document.getElementById(id)?.focus();
  }

  /** The list arrives after the form, and the <select> must have its options before its value. */
  private chooseOnceLoaded(slug: string): void {
    const choosing = effect(() => {
      if (!this.churches().length) {
        return;
      }
      choosing.destroy();
      if (this.churches().some((church) => church.slug === slug)) {
        afterNextRender(() => this.model.update((model) => ({ ...model, church: slug })), {
          injector: this.injector,
        });
      }
    });
  }

  private async send(): Promise<void> {
    this.status.set('sending');
    try {
      await firstValueFrom(this.contact.send({ ...this.model(), token: this.token() }));
      this.status.set('sent');
      this.contactForm().reset({ ...EMPTY });
    } catch (error) {
      this.status.set(this.statusFor(error));
    } finally {
      // A Turnstile token works once: get a fresh one for the next message
      if (this.turnstile && this.widgetId) {
        this.turnstile.reset(this.widgetId);
        this.token.set('');
      }
    }
  }

  private statusFor(error: unknown): SendStatus {
    if (!(error instanceof AppError)) {
      return 'failed';
    }
    // Shown in the form itself, so the global handler must not notify again
    error.markAsHandled();
    switch (error.code) {
      case CONTACT_ERROR_CODES.unavailable:
        return 'unavailable';
      case CONTACT_ERROR_CODES.captcha:
        return 'captcha';
      default:
        return 'failed';
    }
  }

  private async startTurnstile(): Promise<void> {
    const siteKey = environment.turnstileSiteKey;
    const host = this.turnstileHost()?.nativeElement;
    if (!siteKey || !host) {
      return;
    }
    try {
      this.turnstile = await this.loadTurnstile();
      this.widgetId = this.turnstile.render(host, {
        sitekey: siteKey,
        theme: 'light',
        size: 'flexible',
        callback: (token: string) => this.token.set(token),
        'expired-callback': () => this.token.set(''),
        'error-callback': () => this.token.set(''),
      });
    } catch {
      // Without Turnstile the endpoint refuses the message; the error text points to the email
    }
  }

  private loadTurnstile(): Promise<TurnstileApi> {
    const win = this.document.defaultView as (Window & { turnstile?: TurnstileApi }) | null;
    if (win?.turnstile) {
      return Promise.resolve(win.turnstile);
    }
    return new Promise((resolve, reject) => {
      const script = this.document.createElement('script');
      script.src = TURNSTILE_SCRIPT;
      script.async = true;
      script.onload = () => (win?.turnstile ? resolve(win.turnstile) : reject());
      script.onerror = () => reject();
      this.document.head.appendChild(script);
    });
  }
}
