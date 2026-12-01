import { Component, computed, inject, viewChildren } from '@angular/core';
import { NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { OverlayDirective } from '../../../shared/directives/overlay.directive';
import { SiteLanguageService } from '../../../core/services/site-language.service';
import { MobileMenu } from '../mobile-menu/mobile-menu';
import { MAIN_NAV, SiteLink } from '../site-links';
import { isExternal } from '../../../shared/utils/link';

/**
 * Top bar of the public site. Large screens: logo, links ("The ministry" opens a panel), language and
 * Offerings. Smaller screens: logo, Offerings (tablets) and a Menu button that opens the mobile menu.
 */
@Component({
  imports: [
    NgOptimizedImage,
    NgTemplateOutlet,
    RouterLink,
    RouterLinkActive,
    ButtonLink,
    IconDirective,
    OverlayDirective,
    MobileMenu,
  ],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {
  private readonly router = inject(Router);
  private readonly language = inject(SiteLanguageService);
  private readonly panels = viewChildren(OverlayDirective);

  protected readonly nav = MAIN_NAV;
  protected readonly languages = this.language.languages;
  protected readonly isExternal = isExternal;

  protected readonly currentLanguage = computed(
    () => this.languages.find((l) => l.code === this.language.current()) ?? this.languages[0],
  );

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** A dropdown is marked as current when one of its pages is open. */
  protected isGroupActive(children: SiteLink[]): boolean {
    const url = this.url();
    return children.some((c) => !isExternal(c.link) && url.startsWith(c.link));
  }

  protected chooseLanguage(code: string): void {
    this.language.current.set(code);
    this.closePanels();
  }

  /** Picking a link doesn't close a CDK overlay by itself. */
  protected closePanels(): void {
    this.panels().forEach((panel) => panel.close());
  }
}
