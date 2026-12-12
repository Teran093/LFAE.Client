import { Component, inject, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Select } from '../../../shared/components/select/select';
import { SelectOption } from '../../../shared/components/select-option/select-option';
import { NavLink } from '../../../shared/components/nav-link/nav-link';
import { Button } from '../../../shared/components/button/button';
import { AuthService } from '../../../core/services/auth.service';
import { AppError } from '../../../core/errors/app-error';

/** Top bar of the dashboard, with the signed-in user and the sign-out button. */
@Component({
  imports: [NgOptimizedImage, RouterLink, Select, SelectOption, NavLink, Button],
  selector: 'app-dashboard-navbar',
  styleUrl: './dashboard-navbar.css',
  templateUrl: './dashboard-navbar.html',
})
export class DashboardNavbar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly user = this.auth.user;
  protected readonly signingOut = signal(false);
  protected readonly signOutFailed = signal(false);

  /** Ends the session on the server, then shows the login page. */
  protected signOut(): void {
    // Not disabled while it runs: a disabled button would drop the keyboard focus
    if (this.signingOut()) {
      return;
    }
    this.signingOut.set(true);
    this.signOutFailed.set(false);
    this.auth.logout().subscribe({
      next: () =>
        void this.router.navigate(['/dashboard/login'], { queryParams: { status: 'signed_out' } }),
      error: (error: unknown) => {
        // Shown next to the button instead of a toast
        if (error instanceof AppError) {
          error.markAsHandled();
        }
        this.signingOut.set(false);
        this.signOutFailed.set(true);
      },
    });
  }
}
