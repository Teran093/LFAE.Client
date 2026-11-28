import { Component } from '@angular/core';
import { injectGsap } from '../../../../../shared/utils/gsap';

/** The ministry's mission and its verse, Matthew 24:14: the page's signature moment. */
@Component({
  selector: 'app-home-mission',
  styleUrl: './home-mission.css',
  templateUrl: './home-mission.html',
})
export class HomeMission {
  constructor() {
    injectGsap(
      ({ gsap, SplitText }) => {
        // aria none: screen readers read the plain copy in the template; this one is aria-hidden
        const split = SplitText!.create('.mission-quote', {
          type: 'words',
          aria: 'none',
          tag: 'span',
          wordsClass: 'mission-word',
        });

        // The words light up and grow one by one, following the scroll (scrub), as if read aloud.
        // GSAP can't tween oklch colors, so it tweens --lit and the CSS mixes the color.
        // fromTo, not from: --lit has no value of its own, so from() would end at 0 (invisible).
        // Scale (a transform) instead of font-size, so the lines never reflow while scrolling.
        gsap.fromTo(
          split.words,
          { '--lit': 70, scale: 0.9, transformOrigin: '50% 80%' },
          {
            '--lit': 100,
            scale: 1,
            stagger: 0.1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.mission-quote',
              start: 'top 80%',
              end: 'bottom 45%',
              scrub: true,
            },
          },
        );
      },
      { splitText: true },
    );
  }
}
