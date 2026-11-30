import { Component, inject, RESPONSE_INIT } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { AppIconName, IconDirective } from '../../../shared/directives/icon.directive';

// TODO: i18n (labels)
const SECTIONS: { label: string; link: string; icon: AppIconName }[] = [
  { label: 'Churches', link: '/churches', icon: 'phosphorMapPin' },
  { label: 'Events', link: '/events', icon: 'phosphorCalendarBlank' },
  { label: 'CEAPE', link: '/ceape', icon: 'phosphorCheckCircle' },
  { label: 'Resources', link: '/resources', icon: 'phosphorFolderOpen' },
  { label: 'About us', link: '/about', icon: 'phosphorGlobe' },
  { label: 'Contact us', link: '/contact-us', icon: 'phosphorEnvelope' },
  { label: 'Offerings', link: '/offerings', icon: 'phosphorHandHeart' },
];

/** Shown for any URL that matches no page, and for unknown events or churches. */
@Component({
  imports: [RouterLink, PageHeader, ButtonLink, IconDirective],
  selector: 'app-not-found-page',
  styleUrl: './not-found-page.css',
  templateUrl: './not-found-page.html',
})
export class NotFoundPage {
  protected readonly sections = SECTIONS;

  constructor() {
    // Only set during SSR: makes the server answer with HTTP 404 instead of 200
    const responseInit = inject(RESPONSE_INIT, { optional: true });
    if (responseInit) {
      responseInit.status = 404;
    }
  }
}
