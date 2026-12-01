import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ButtonLink } from '../../../../../shared/components/button-link/button-link';
import { IconDirective } from '../../../../../shared/directives/icon.directive';

// TODO: i18n
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** The ministry's training and tools: Immersion (featured, external) and CEAPE. */
@Component({
  imports: [NgOptimizedImage, ButtonLink, IconDirective],
  selector: 'app-home-programs',
  styleUrl: './home-programs.css',
  templateUrl: './home-programs.html',
})
export class HomePrograms {
  protected readonly immersionUrl =
    'https://oquetemosvistoeouvido.com.br/category/imersao/imersao-ingles/';

  /** Immersion has one devotional per weekday; today's is highlighted. */
  protected readonly weekdays = WEEKDAYS;
  /** Today in the ministry's time zone, so the server (SSR) and the browser agree. */
  protected readonly today = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    timeZone: 'Europe/Madrid',
  }).format(new Date());
}
