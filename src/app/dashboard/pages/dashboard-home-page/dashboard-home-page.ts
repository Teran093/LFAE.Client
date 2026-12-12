import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { DASHBOARD_NAV, visibleGroups } from '../../layout/dashboard-links';
import { AuthService } from '../../../core/services/auth.service';

/** Dashboard start page: every section with one line about what it's for. */
@Component({
  imports: [RouterLink, IconDirective],
  selector: 'app-dashboard-home-page',
  templateUrl: './dashboard-home-page.html',
})
export class DashboardHomePage {
  private readonly auth = inject(AuthService);

  // Home itself is skipped: the page would link to itself
  protected readonly groups = computed(() =>
    visibleGroups(
      DASHBOARD_NAV.map((group) => ({
        ...group,
        links: group.links.filter((link) => link.link !== '/dashboard'),
      })),
      this.auth.user()?.role,
    ),
  );
}
