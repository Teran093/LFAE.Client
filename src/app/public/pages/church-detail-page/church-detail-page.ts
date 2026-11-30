import { Component, computed, effect, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TextLink } from '../../../shared/components/text-link/text-link';
import { map } from 'rxjs';
import { ChurchService } from '../../../core/services/church.service';
import { EventService } from '../../../core/services/event.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { EventCard } from '../../../shared/components/event-card/event-card';
import { PageHeader, PageHeaderImage } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { appleMapsUrl, formatService, googleMapsUrl } from '../../../shared/utils/churches';
import { CONTACT_EMAIL } from '../../layout/site-links';
import { NotFoundPage } from '../not-found-page/not-found-page';

/** One church: services, address, directions, street map, what to expect and its events. */
@Component({
  imports: [
    NgOptimizedImage,
    RouterLink,
    TextLink,
    PageHeader,
    ButtonLink,
    EventCard,
    IconDirective,
    NotFoundPage,
  ],
  selector: 'app-church-detail-page',
  styleUrl: './church-detail-page.css',
  templateUrl: './church-detail-page.html',
})
export class ChurchDetailPage {
  private readonly churches = inject(ChurchService);
  private readonly events = inject(EventService);
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id') ?? '')),
    { initialValue: '' },
  );

  protected readonly church = computed(() => this.churches.find(this.id()));
  protected readonly headerImage = computed<PageHeaderImage | undefined>(() => {
    const church = this.church();
    return church?.image ? { src: church.image, alt: church.imageAlt ?? '' } : undefined;
  });
  protected readonly churchEvents = computed(() => this.events.atChurch(this.id()));
  protected readonly others = computed(() =>
    this.churches.all().filter((church) => church.id !== this.id()),
  );
  protected readonly crumbs = [{ label: 'Churches', link: '/churches' }]; // TODO: i18n
  protected readonly email = CONTACT_EMAIL;
  protected readonly formatService = formatService;
  protected readonly googleMapsUrl = googleMapsUrl;
  protected readonly appleMapsUrl = appleMapsUrl;

  constructor() {
    // The route title can't know the church's name, so it is set here
    const title = inject(Title);
    effect(() => {
      const church = this.church();
      // TODO: i18n
      title.setTitle(`${church ? church.name : 'Page not found'} | Life For All Europe`);
    });
  }
}
