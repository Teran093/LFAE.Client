import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { PageHeader, PageHeaderImage } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { injectGsap } from '../../../shared/utils/gsap';
import { CONTACT_EMAIL, SOCIAL_LINKS } from '../../layout/site-links';

/** Who the ministry is: welcome, mission, vision, values, and how to get connected. */
@Component({
  imports: [NgOptimizedImage, PageHeader, ButtonLink, IconDirective],
  selector: 'app-about-us-page',
  styleUrl: './about-us-page.css',
  templateUrl: './about-us-page.html',
})
export class AboutUsPage {
  // TODO: i18n (alt)
  protected readonly headerImage: PageHeaderImage = {
    src: '/images/home/join-sisters-embracing.webp',
    alt: 'Two women embracing at a conference',
  };
  protected readonly channels = SOCIAL_LINKS;
  protected readonly email = CONTACT_EMAIL;

  constructor() {
    injectGsap(({ gsap }) => {
      // The page's one moment: the five values rise in one after another
      gsap.from('.value', {
        y: 16,
        opacity: 0,
        duration: 0.5,
        ease: 'power2.out',
        stagger: 0.15,
        scrollTrigger: { trigger: '.values', start: 'top 85%', once: true },
      });
    });
  }
}
