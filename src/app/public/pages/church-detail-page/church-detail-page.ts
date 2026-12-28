import { Component, computed, effect, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TextLink } from '../../../shared/components/text-link/text-link';
import { map } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { ChurchDetail } from '../../../core/models/church';
import { ChurchService } from '../../../core/services/church.service';
import { EventService } from '../../../core/services/event.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { ContentUnavailable } from '../../../shared/components/content-unavailable/content-unavailable';
import { EventCard } from '../../../shared/components/event-card/event-card';
import { PageHeader, PageHeaderImage } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { PhotoLoading } from '../../../shared/directives/photo-loading.directive';
import {
  appleMapsUrl,
  formatMeetingTime,
  googleMapsUrl,
  streetMapOf,
} from '../../../shared/utils/churches';
import { CONTACT_EMAIL } from '../../layout/site-links';
import { NotFoundPage } from '../not-found-page/not-found-page';

/** One church: meetings, address, contact, street map, what to expect, photos and its events. */
@Component({
  imports: [
    NgOptimizedImage,
    RouterLink,
    TextLink,
    PageHeader,
    PhotoLoading,
    ButtonLink,
    ContentUnavailable,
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
  private readonly slug = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('slug') ?? '')),
    { initialValue: '' },
  );

  private readonly detail = this.churches.detailResource(this.slug);
  protected readonly status = this.detail.status;

  /**
   * The church. Coming from the list, what the list knows shows at once and the rest (its texts,
   * contact and photos) joins it when it arrives.
   */
  protected readonly church = computed<ChurchDetail | undefined>(() => {
    if (this.detail.hasValue()) {
      return this.detail.value();
    }
    const known = this.status() === 'loading' ? this.churches.find(this.slug()) : undefined;
    return known && { ...known, description: [], contact: null, gallery: [] };
  });
  /** The API answered that there is no such church, instead of failing. */
  protected readonly isNotFound = computed(() => {
    const error = this.detail.error();
    return error instanceof AppError && error.httpStatus === 404;
  });
  protected readonly headerImage = computed<PageHeaderImage | undefined>(() => {
    const cover = this.church()?.cover;
    return cover ? { src: cover.url, alt: cover.alt } : undefined;
  });
  protected readonly streetMap = computed(() => {
    const church = this.church();
    return church ? streetMapOf(church) : null;
  });
  /** "tel:" takes the digits without spaces. */
  protected readonly phoneLink = computed(() => {
    const phone = this.church()?.contact?.phone;
    return phone ? `tel:${phone.replace(/[^+\d]/g, '')}` : null;
  });
  protected readonly churchEvents = computed(() => this.events.atChurch(this.slug()));
  protected readonly others = computed(() =>
    this.churches.list().filter((church) => church.slug !== this.slug()),
  );
  protected readonly crumbs = [{ label: 'Churches', link: '/churches' }]; // TODO: i18n
  protected readonly email = CONTACT_EMAIL;
  protected readonly formatMeetingTime = formatMeetingTime;
  protected readonly googleMapsUrl = googleMapsUrl;
  protected readonly appleMapsUrl = appleMapsUrl;

  constructor() {
    // The route title can't know the church's name, so it is set here
    const title = inject(Title);
    effect(() => {
      const fallback = this.isNotFound() ? 'Page not found' : 'Church';
      // TODO: i18n
      title.setTitle(`${this.church()?.name ?? fallback} | Life For All Europe`);
    });
  }

  protected retry(): void {
    this.detail.reload();
  }
}
