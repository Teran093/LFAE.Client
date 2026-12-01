import {
  afterNextRender,
  Component,
  contentChildren,
  DOCUMENT,
  inject,
  input,
} from '@angular/core';
import { Router } from '@angular/router';
import { PageHeader } from '../../page-header/page-header';
import { LegalSection } from '../legal-section/legal-section';

/**
 * Layout of the Privacy and Terms pages: the page header, an "On this page" list of the sections
 * (beside the text on large screens) and the projected text. The list is built from the
 * `app-legal-section` elements inside it.
 */
@Component({
  imports: [PageHeader],
  selector: 'app-legal-layout',
  templateUrl: './legal-layout.html',
  host: { class: 'flex grow flex-col' },
})
export class LegalLayout {
  public heading = input.required<string>();
  /** Dates as published, e.g. "Effective date: 27/06/2025". */
  public intro = input<string>();

  /** The projected sections, in order. Read from Angular's tree, so it works during SSR too. */
  public readonly sections = contentChildren(LegalSection);

  /** This page's path, so each link (and Ctrl+click) points to this page, not the home page. */
  protected readonly path = inject(Router).url.split('#')[0];
  private readonly document = inject(DOCUMENT);

  constructor() {
    // A link with a section (e.g. /privacy#section-8) must land on it. The browser jumps there,
    // but the layout scrolls back to the top when the page opens, so jump again once rendered
    afterNextRender(() => {
      const id = this.document.location.hash.slice(1);
      if (id) {
        this.document.getElementById(id)?.scrollIntoView({ block: 'start' });
      }
    });
  }

  /**
   * The router's anchor scrolling only scrolls the window, while this app scrolls inside the
   * layout. So scroll here, and move focus too, so keyboard and screen reader users land on the
   * section.
   */
  protected goTo(event: Event, id: string): void {
    const target = this.document.getElementById(id);
    if (!target) {
      return;
    }
    event.preventDefault();
    target.scrollIntoView({ block: 'start' });
    target.focus({ preventScroll: true });
    // Keep the section in the address bar, so it can be shared and bookmarked
    this.document.defaultView?.history.replaceState(history.state, '', `${this.path}#${id}`);
  }
}
