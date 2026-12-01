import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ButtonLink } from '../../../../../shared/components/button-link/button-link';
import { injectGsap } from '../../../../../shared/utils/gsap';

/** Invitation to get to know the ministry, next to an album of photos with depth. */
@Component({
  imports: [NgOptimizedImage, ButtonLink],
  selector: 'app-home-join',
  styleUrl: './home-join.css',
  templateUrl: './home-join.html',
})
export class HomeJoin {
  constructor() {
    injectGsap(({ gsap }) => {
      gsap.utils.toArray<HTMLElement>('.photo-slot').forEach((slot) => {
        const drop = Number(slot.dataset['drop']);

        // Drop into place: extra tilt and offset that settle as the album scrolls into view
        gsap.from(slot, {
          rotation: drop,
          xPercent: drop * 1.5,
          yPercent: -25,
          ease: 'none',
          scrollTrigger: { trigger: '.join', start: 'top 90%', end: 'top 30%', scrub: true },
        });

        // Depth: each slot then moves at its own speed while the section scrolls by
        gsap.to(slot, {
          y: () => (Number(slot.dataset['depth']) / 100) * slot.offsetHeight,
          ease: 'none',
          scrollTrigger: { trigger: '.join', start: 'top 30%', end: 'bottom top', scrub: true },
        });
      });
    });
  }
}
