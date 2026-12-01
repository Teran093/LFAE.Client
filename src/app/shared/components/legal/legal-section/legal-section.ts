import { Component, computed, inject, input } from '@angular/core';
import { LegalLayout } from '../legal-layout/legal-layout';

/**
 * A numbered part of a legal text, inside `app-legal-layout`. It renders the `<section>` and its
 * `<h2>`, and the layout lists it in "On this page" by itself.
 */
@Component({
  selector: 'app-legal-section',
  templateUrl: './legal-section.html',
  host: { class: 'block' },
})
export class LegalSection {
  /** As published, with its number, e.g. "8. Use of Cookies and Trackers". */
  public heading = input.required<string>();

  private readonly layout = inject(LegalLayout);

  /**
   * "section-8" for the 8th section: built from its position, so links shared before
   * (/privacy#section-8) keep working.
   */
  public readonly id = computed(() => `section-${this.layout.sections().indexOf(this) + 1}`);
}
