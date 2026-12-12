import { afterNextRender, Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Location, NgOptimizedImage } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { Toaster } from '../../../shared/components/toaster/toaster';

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
  imports: [NgOptimizedImage, RouterLink, IconDirective, Toaster],
  selector: 'app-login-page',
  styleUrl: './login-page.css',
  templateUrl: './login-page.html',
  // Outside DashboardLayout, so it takes the dashboard's light or dark theme itself
  host: { class: 'theme-system' },
})
export class LoginPage {
  protected readonly auth = inject(AuthService);
  private readonly location = inject(Location);
  private readonly notifications = inject(NotificationService);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly queryParams = toSignal(inject(ActivatedRoute).queryParamMap);

  /** Why signing in failed, shown above the button until the person tries again. */
  protected readonly error = computed(() => {
    const error = this.queryParams()?.get('error');
    return error ? (ERROR_MESSAGES[error] ?? ERROR_MESSAGES['failed']) : null;
  });

  constructor() {
    // Arriving here after an action (signing out, a refused sign-in): move focus to the page's
    // heading, so keyboard and screen reader users start from the top of the new page
    afterNextRender(() => {
      const signedOut = this.queryParams()?.get('status') === 'signed_out';
      if (signedOut) {
        this.notifications.success("You've signed out."); // TODO: i18n
        // Drop the flag, so reloading doesn't confirm it again. Only the address changes: a second
        // navigation would cut the page's view transition short
        this.location.replaceState('/dashboard/login');
      }
      if (signedOut || this.error()) {
        this.heading().nativeElement.focus();
      }
    });
  }
}
