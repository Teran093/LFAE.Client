import { afterNextRender, Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NgOptimizedImage } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { IconDirective } from '../../../shared/directives/icon.directive';

/** A message shown above the sign-in button, with how urgently it is announced. */
interface LoginMessage {
  kind: 'error' | 'info';
  text: string;
}

// TODO: i18n
/** `?error=` values: `no_access` and `failed` come from the API, the others from this app. */
const ERROR_MESSAGES: Record<string, string> = {
  no_access:
    "This Google account doesn't have access to the dashboard. Sign in with the account the LFAE team added for you, or ask them to add it.",
  failed: "Signing in didn't work. Please try again.",
  expired: 'Your session has ended. Sign in again to continue.',
  unavailable: "The dashboard can't be reached right now. Please try again in a few minutes.",
};

/** Sign-in page of the dashboard. Google proves who the person is; the API decides if they get in. */
@Component({
  imports: [NgOptimizedImage, RouterLink, IconDirective],
  selector: 'app-login-page',
  styleUrl: './login-page.css',
  templateUrl: './login-page.html',
  // Outside DashboardLayout, so it takes the dashboard's light or dark theme itself
  host: { class: 'theme-system' },
})
export class LoginPage {
  protected readonly auth = inject(AuthService);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly queryParams = toSignal(inject(ActivatedRoute).queryParamMap);

  protected readonly message = computed<LoginMessage | null>(() => {
    const params = this.queryParams();
    const error = params?.get('error');
    if (error) {
      return { kind: 'error', text: ERROR_MESSAGES[error] ?? ERROR_MESSAGES['failed'] };
    }
    if (params?.get('status') === 'signed_out') {
      return { kind: 'info', text: "You've signed out." }; // TODO: i18n
    }
    return null;
  });

  constructor() {
    // Arriving here after an action (signing out, a refused sign-in): move focus to the page's
    // heading, so keyboard and screen reader users start from the top of the new page
    afterNextRender(() => {
      if (this.message()) {
        this.heading().nativeElement.focus();
      }
    });
  }
}
