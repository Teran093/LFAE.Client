import { Component, ElementRef, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from '../navbar/navbar';
import { Footer } from '../footer/footer';

/** Shell of the public site: navbar on top, then the page and the footer in one scroll area. */
@Component({
  imports: [Navbar, Footer, RouterOutlet],
  selector: 'app-public-layout',
  styleUrl: './public-layout.css',
  templateUrl: './public-layout.html',
})
export class PublicLayout {
  // Optional: the first page is activated before this view's queries are ready
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  /**
   * The router only resets the window's scroll, and here a div scrolls. Runs when the new page is
   * in place (with View Transitions that is after NavigationEnd). scrollTo is missing on the server.
   */
  protected scrollToTop(): void {
    this.scroller()?.nativeElement.scrollTo?.({ top: 0 });
  }

  /** A plain "#main-content" link would go through the router (base href) and reload home. */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
