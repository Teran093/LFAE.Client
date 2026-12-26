import { Component, computed, inject, isDevMode, output, signal } from '@angular/core';
import { NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { AuthService } from '../../../core/services/auth.service';
import { UnsavedChangesService } from '../../../core/services/unsaved-changes.service';
import { AppError } from '../../../core/errors/app-error';
import { DASHBOARD_DEV_LINK, DASHBOARD_NAV, visibleGroups } from '../dashboard-links';
import { ROLE_LABELS } from '../../role-labels';

/** Brand, section links and the signed-in user. Shown fixed on desktop and in the drawer. */
@Component({
  imports: [NgOptimizedImage, NgTemplateOutlet, RouterLink, RouterLinkActive, IconDirective],
  selector: 'app-dashboard-sidebar',
  templateUrl: './dashboard-sidebar.html',
  host: { class: 'flex h-full flex-col bg-primary-active text-surface' },
})
export class DashboardSidebar {
  /** Emitted when a link is clicked, so the drawer can close. */
  public readonly navigated = output();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly unsavedChanges = inject(UnsavedChangesService);

  protected readonly user = this.auth.user;
  protected readonly groups = computed(() => visibleGroups(DASHBOARD_NAV, this.user()?.role));
  protected readonly devLink = isDevMode() ? DASHBOARD_DEV_LINK : undefined;
  protected readonly initial = computed(() => this.user()?.displayName.trim().charAt(0) ?? '');
  protected readonly roleLabel = computed(() => {
    const role = this.user()?.role;
    return role ? ROLE_LABELS[role] : '';
  });
  protected readonly signingOut = signal(false);
  protected readonly signOutFailed = signal(false);

  /** Ends the session on the server, then shows the login page. */
  protected async signOut(): Promise<void> {
    // Not disabled while it runs: a disabled button would drop the keyboard focus
    if (this.signingOut()) {
      return;
    }
    // Asked here, before the session ends: the route's guard would be too late
    if (!(await this.unsavedChanges.canLeave())) {
      return;
    }
    this.signingOut.set(true);
    this.signOutFailed.set(false);
    this.auth.logout().subscribe({
      next: () => {
        this.navigated.emit();
        void this.router.navigate(['/dashboard/login'], { queryParams: { status: 'signed_out' } });
      },
      error: (error: unknown) => {
        // Shown under the button instead of a toast
        if (error instanceof AppError) {
          error.markAsHandled();
        }
        this.signingOut.set(false);
        this.signOutFailed.set(true);
      },
    });
  }
}
