import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ButtonLink } from '../../../../../shared/components/button-link/button-link';
import { injectGsap } from '../../../../../shared/utils/gsap';
import { driftOnScroll } from '../../../../../shared/utils/motion';

/** First screen of the home: worship photo, the ministry's line and the two main paths. */
@Component({
  imports: [NgOptimizedImage, ButtonLink],
  selector: 'app-home-hero',
  styleUrl: './home-hero.css',
  templateUrl: './home-hero.html',
})
export class HomeHero {
  constructor() {
    injectGsap(({ gsap }) => {
      // The crown drifts down slower than the page scrolls, which gives the hero depth
      driftOnScroll(gsap, '.hero-crown', '.hero');
    });
  }
}
