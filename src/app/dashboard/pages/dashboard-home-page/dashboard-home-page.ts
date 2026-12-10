import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { DASHBOARD_NAV } from '../../layout/dashboard-links';

/** Dashboard start page: every section with one line about what it's for. */
@Component({
  imports: [RouterLink, IconDirective],
  selector: 'app-dashboard-home-page',
  templateUrl: './dashboard-home-page.html',
})
export class DashboardHomePage {
  // Home itself is skipped: the page would link to itself
  protected readonly groups = DASHBOARD_NAV.map((group) => ({
    ...group,
    links: group.links.filter((link) => link.link !== '/dashboard'),
  }));
}
