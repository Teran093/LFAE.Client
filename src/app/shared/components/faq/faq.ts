import { Component, input } from '@angular/core';
import { IconDirective } from '../../directives/icon.directive';

/** A question and its answer, one string per paragraph. */
export interface FaqItem {
  question: string;
  answer: string[];
}

/** Questions that open in place. Native `<details>`, so it works without JavaScript. */
@Component({
  imports: [IconDirective],
  selector: 'app-faq',
  templateUrl: './faq.html',
  host: { class: 'block' },
})
export class Faq {
  public items = input.required<FaqItem[]>();
}
