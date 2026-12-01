import { Component, computed, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Params, RouterLink } from '@angular/router';
import { linkKind } from '../../utils/link';

/**
 * A text link outside running text ("See all events", "Directions"), with a 44px tap target.
 * http(s) links open in a new tab and say so; mailto: and tel: open the visitor's app.
 * Put the gap between an icon and the text on the host, e.g. `class="gap-2"`.
 * Inside a paragraph, use a plain `<a class="text-link">` instead.
 */
@Component({
  imports: [NgTemplateOutlet, RouterLink],
  selector: 'app-text-link',
  templateUrl: './text-link.html',
  host: { class: 'inline-flex' },
})
export class TextLink {
  /** App route (e.g. "/events"), full external URL, or a mailto:/tel: link. */
  public link = input.required<string>();
  /** Query parameters for an app route, e.g. `{ church: 'gijon' }`. */
  public queryParams = input<Params>();
  /** Extra words only for screen readers, e.g. "of Church in Madrid". */
  public srText = input<string>();

  protected readonly kind = computed(() => linkKind(this.link()));
}
