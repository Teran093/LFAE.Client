import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IconDirective } from '../../../shared/directives/icon.directive';

/**
 * Stand-in for the dashboard sections that aren't built yet, so the sidebar never leads to a 404.
 * The heading comes from the route's `data.heading`.
 */
@Component({
  imports: [RouterLink, IconDirective],
  selector: 'app-dashboard-coming-soon-page',
  templateUrl: './dashboard-coming-soon-page.html',
})
export class DashboardComingSoonPage {
  protected readonly heading: string = inject(ActivatedRoute).snapshot.data['heading'] ?? '';
}
