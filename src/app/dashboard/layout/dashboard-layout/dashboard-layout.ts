import { Component, ElementRef, viewChild } from '@angular/core';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { UnsavedChangesDialog } from '../../components/unsaved-changes-dialog/unsaved-changes-dialog';
import { DashboardSidebar } from '../dashboard-sidebar/dashboard-sidebar';
import { DashboardDrawer } from '../dashboard-drawer/dashboard-drawer';
import { Toaster } from '../../../shared/components/toaster/toaster';

/** Shell of the dashboard: the sidebar (a drawer on small screens) and the current page. */
@Component({
  imports: [
    CdkScrollable,
    NgOptimizedImage,
    RouterLink,
    RouterOutlet,
    IconDirective,
    DashboardSidebar,
    DashboardDrawer,
    Toaster,
    UnsavedChangesDialog,
  ],
  selector: 'app-dashboard-layout',
  templateUrl: './dashboard-layout.html',
  // theme-system: the dashboard follows the system's light or dark theme (see token.css)
  host: { class: 'theme-system flex size-full bg-page text-ink' },
})
export class DashboardLayout {
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  /** <main> is the scroll area, so a new page would otherwise open scrolled down. */
  protected scrollToTop(): void {
    this.main().nativeElement.scrollTo?.({ top: 0 });
  }

  /** A plain "#dashboard-main" link would go through the router (base href) and reload home. */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
