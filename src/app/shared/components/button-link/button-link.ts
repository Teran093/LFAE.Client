import { Component, computed, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Params, RouterLink } from '@angular/router';
import { VariantBase } from '../../bases/variant-base';
import { Align } from '../../models/variants.types';
import { linkKind } from '../../utils/link';
import { buildVariantClasses } from '../../utils/style-variants';

/**
 * A link that looks like `app-button`. Use it for navigation; use `app-button` for actions.
 * Links that start with http(s) open in a new tab; mailto: and tel: links open the visitor's
 * email or phone app. `disabled` has no effect: links can't be disabled.
 */
@Component({
  imports: [NgTemplateOutlet, RouterLink],
  selector: 'app-button-link',
  styleUrl: './button-link.css',
  templateUrl: './button-link.html',
})
export class ButtonLink extends VariantBase {
  protected readonly prefix = 'ctrl';

  /** App route (e.g. "/events"), full external URL, or a mailto:/tel: link. */
  public link = input.required<string>();
  /** Query parameters for an app route, e.g. `{ church: 'gijon' }`. */
  public queryParams = input<Params>();
  /** Extra words only for screen readers, e.g. "of Church in Madrid". */
  public srText = input<string>();
  /** Horizontal alignment of the content. */
  public align = input<Align>('center');

  protected readonly kind = computed(() => linkKind(this.link()));

  protected classes = computed(() =>
    buildVariantClasses({
      ...this.variantConfig(),
      prefix: this.prefix,
      align: this.align(),
    }),
  );
}
