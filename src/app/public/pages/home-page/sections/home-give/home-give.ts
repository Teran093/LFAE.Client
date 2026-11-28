import { Component } from '@angular/core';
import { ButtonLink } from '../../../../../shared/components/button-link/button-link';
import { IconDirective } from '../../../../../shared/directives/icon.directive';

/** Closing call to give, on navy with light spreading from the crown. */
@Component({
  imports: [ButtonLink, IconDirective],
  selector: 'app-home-give',
  styleUrl: './home-give.css',
  templateUrl: './home-give.html',
})
export class HomeGive {}
