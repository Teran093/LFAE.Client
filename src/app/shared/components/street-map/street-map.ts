import { NgOptimizedImage } from '@angular/common';
import { Component, input } from '@angular/core';
import { IconDirective } from '../../directives/icon.directive';

/** The picture of the streets around a church, from streetMapOf(), with a pin on the church. */
@Component({
  imports: [NgOptimizedImage, IconDirective],
  selector: 'app-street-map',
  templateUrl: './street-map.html',
  host: { class: 'block' },
})
export class StreetMap {
  public readonly src = input.required<string>();
  public readonly address = input.required<string>();
  /** Only when it is the page's main image. */
  public readonly priority = input(false);
}
