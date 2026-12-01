import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Button } from '../../../shared/components/button/button';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { SiteLanguageService } from '../../../core/services/site-language.service';
import { MAIN_NAV } from '../site-links';
import { isExternal } from '../../../shared/utils/link';

/**
 * Full-screen menu for phones and tablets (a side sheet from tablets up). A native modal
 * <dialog>: the browser keeps focus inside, closes it with Esc and returns focus afterwards.
 */
@Component({
  imports: [
    NgOptimizedImage,
    NgTemplateOutlet,
    RouterLink,
    RouterLinkActive,
    Button,
    ButtonLink,
    IconDirective,
  ],
  selector: 'app-mobile-menu',
  styleUrl: './mobile-menu.css',
  templateUrl: './mobile-menu.html',
  // Clicks bubble here from the dialog; the keyboard equivalent is Esc, which the browser handles
  host: { '(click)': 'closeOnBackdrop($event)' },
})
export class MobileMenu {
  private readonly languageService = inject(SiteLanguageService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  public readonly isOpen = signal(false);

  protected readonly nav = MAIN_NAV;
  protected readonly languages = this.languageService.languages;
  protected readonly current = this.languageService.current;
  protected readonly isExternal = isExternal;

  /** Only called from a click, so it never runs on the server. */
  public open(): void {
    this.dialog().nativeElement.showModal();
    this.isOpen.set(true);
  }

  public close(): void {
    this.dialog().nativeElement.close();
  }

  /** On tablets the sheet doesn't fill the screen: a click on the dimmed area closes it. */
  protected closeOnBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
