import { Component } from '@angular/core';
import { TextLink } from '../../../shared/components/text-link/text-link';
import { PageHeader, PageHeaderImage } from '../../../shared/components/page-header/page-header';

/** The ministry's statement of faith, copied word for word from the old site. */
@Component({
  imports: [PageHeader, TextLink],
  selector: 'app-beliefs-page',
  styleUrl: './beliefs-page.css',
  templateUrl: './beliefs-page.html',
})
export class BeliefsPage {
  protected readonly crumbs = [{ label: 'About us', link: '/about' }]; // TODO: i18n
  protected readonly headerImage: PageHeaderImage = {
    src: '/images/beliefs/header.webp',
    // TODO: i18n
    alt: 'An open Bible on a table',
    // The Bible sits in the image's right half: keep it in view on narrow screens
    position: '72% center',
  };
}
