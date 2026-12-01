import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { Crumb, PageHeader } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';

/** Where people sign up to become Kingdom Investors. */
const FORM_URL = 'https://forms.gle/Y4UAFgWA5sSx9dHX6';

/** Kingdom Investors, IVPT's giving project for missions, with IVPT's English text. */
@Component({
  imports: [NgOptimizedImage, PageHeader, ButtonLink, IconDirective],
  selector: 'app-kingdom-investors-page',
  styleUrl: './kingdom-investors-page.css',
  templateUrl: './kingdom-investors-page.html',
})
export class KingdomInvestorsPage {
  // TODO: i18n
  protected readonly crumbs: Crumb[] = [{ label: 'Programs', link: '/programs' }];
  protected readonly formUrl = FORM_URL;
}
