import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageHeader } from '../../../shared/components/page-header/page-header';

/** The ministry's statement of faith, copied word for word from the old site. */
@Component({
  imports: [PageHeader, RouterLink],
  selector: 'app-beliefs-page',
  styleUrl: './beliefs-page.css',
  templateUrl: './beliefs-page.html',
})
export class BeliefsPage {
  protected readonly crumbs = [{ label: 'About us', link: '/about' }]; // TODO: i18n
}
