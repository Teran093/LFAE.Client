import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Shown for any /dashboard/... URL that matches no page, inside the dashboard layout.
 * The dashboard renders only in the browser (RenderMode.Client), so unlike the public
 * NotFoundPage it can't set an HTTP 404 status.
 */
@Component({
  imports: [RouterLink],
  selector: 'app-dashboard-not-found-page',
  styleUrl: './dashboard-not-found-page.css',
  templateUrl: './dashboard-not-found-page.html',
})
export class DashboardNotFoundPage {}
