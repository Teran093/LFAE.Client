import { Component, isDevMode, output } from '@angular/core';
import { NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { DASHBOARD_DEV_LINK, DASHBOARD_NAV } from '../dashboard-links';

/** Brand, section links and footer of the dashboard. Shown fixed on desktop and in the drawer. */
@Component({
  imports: [NgOptimizedImage, NgTemplateOutlet, RouterLink, RouterLinkActive, IconDirective],
  selector: 'app-dashboard-sidebar',
  templateUrl: './dashboard-sidebar.html',
  host: { class: 'flex h-full flex-col bg-primary-active text-surface' },
})
export class DashboardSidebar {
  /** Emitted when a link is clicked, so the drawer can close. */
  public readonly navigated = output();

  protected readonly groups = DASHBOARD_NAV;
  protected readonly devLink = isDevMode() ? DASHBOARD_DEV_LINK : undefined;
}
