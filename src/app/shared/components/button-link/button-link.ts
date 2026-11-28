import { Component, computed, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { VariantBase } from '../../bases/variant-base';
import { Align } from '../../models/variants.types';
import { buildVariantClasses } from '../../utils/style-variants';

/**
 * A link that looks like `app-button`. Use it for navigation; use `app-button` for actions.
 * Links that start with http(s) open in a new tab. `disabled` has no effect: links can't be disabled.
 */
@Component({
  imports: [NgTemplateOutlet, RouterLink],
  selector: 'app-button-link',
  styleUrl: './button-link.css',
  templateUrl: './button-link.html',
})
export class ButtonLink extends VariantBase {
  protected readonly prefix = 'ctrl';

  /** App route (e.g. "/events") or full external URL. */
  public link = input.required<string>();
  /** Horizontal alignment of the content. */
  public align = input<Align>('center');

  protected isExternal = computed(() => /^https?:\/\//.test(this.link()));

  protected classes = computed(() =>
    buildVariantClasses({
      ...this.variantConfig(),
      prefix: this.prefix,
      align: this.align(),
    }),
  );
}
