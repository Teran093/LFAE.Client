import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ButtonLink } from '../../../../../shared/components/button-link/button-link';
import { injectGsap } from '../../../../../shared/utils/gsap';

/** Invitation to get to know the ministry, with a collage of photos that has depth. */
@Component({
  imports: [NgOptimizedImage, ButtonLink],
  selector: 'app-home-join',
  styleUrl: './home-join.css',
  templateUrl: './home-join.html',
})
export class HomeJoin {
  constructor() {
    injectGsap(({ gsap }) => {
      // Each photo moves at its own speed (data-depth) while the section scrolls by: depth, not 3D
      gsap.utils.toArray<HTMLElement>('[data-depth]').forEach((photo) => {
        gsap.to(photo, {
          yPercent: Number(photo.dataset['depth']),
          ease: 'none',
          scrollTrigger: { trigger: '.join', start: 'top bottom', end: 'bottom top', scrub: true },
        });
      });
    });
  }
}
