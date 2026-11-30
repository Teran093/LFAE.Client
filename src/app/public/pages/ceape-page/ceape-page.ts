import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { PageHeader, PageHeaderImage } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { injectGsap } from '../../../shared/utils/gsap';

/** A way to reach CEAPE, as published on the old site. */
interface CeapeContact {
  /** Visible text, e.g. the person's name and number. */
  label: string;
  /** What the link does, for screen readers and buttons. */
  action: string;
  href: string;
  icon: 'phosphorPhone' | 'phosphorEnvelope';
}

// Copied word for word from the old site (docs/audit/pages/ceape). COE is written CODE.
// TODO: i18n
const ROUTINE = [
  'Calling on the name of the Lord',
  'Daily prayer',
  'Continuous Bible reading',
  'Spiritual war cries',
  'Deep immersion in the Word',
  'Connection with local churches',
  'Visits for care and shepherding',
  'Preaching the gospel using “Can I pray for you?”',
];

const FACILITIES = [
  'Shared rooms with beds and wardrobes',
  'Kitchen and dining hall',
  'Study and prayer rooms',
  'Spaces for fellowship and group activities',
  'Outdoor area for meditation and rest',
];

const TEAM = [
  { role: 'Lead Coordinator', task: 'responsible for spiritual formation and overall direction' },
  { role: 'Maintenance Manager', task: 'oversees upkeep and repairs' },
  { role: 'Administrative Manager', task: 'handles financial and organizational management' },
  { role: 'Kitchen Manager', task: 'in charge of meals and nutrition for the missionaries' },
  { role: 'Logistics Manager', task: 'supports activities and transportation' },
];

const CONTACTS: CeapeContact[] = [
  {
    label: 'Tarik: +34 664 82 65 95',
    action: 'Call Tarik',
    href: 'tel:+34664826595',
    icon: 'phosphorPhone',
  },
  {
    label: 'Josman: +351 916 945 048',
    action: 'Call Josman',
    href: 'tel:+351916945048',
    icon: 'phosphorPhone',
  },
  {
    label: 'ceapecoe@gmail.com',
    action: 'Email CEAPE',
    href: 'mailto:ceapecoe@gmail.com',
    icon: 'phosphorEnvelope',
  },
];

/** CEAPE, the ministry's missionary training centre, with the old site's text. */
@Component({
  imports: [NgOptimizedImage, PageHeader, ButtonLink, IconDirective],
  selector: 'app-ceape-page',
  styleUrl: './ceape-page.css',
  templateUrl: './ceape-page.html',
})
export class CeapePage {
  // TODO: i18n (alt)
  protected readonly headerImage: PageHeaderImage = {
    src: '/images/home/program-ceape.webp',
    alt: 'Students in a training session at CEAPE',
  };
  protected readonly routine = ROUTINE;
  protected readonly facilities = FACILITIES;
  protected readonly team = TEAM;
  protected readonly contacts = CONTACTS;

  constructor() {
    injectGsap(({ gsap }) => {
      // The page's one moment: the practices of the routine appear one after another
      gsap.from('.routine-item', {
        y: 20,
        opacity: 0,
        duration: 0.5,
        ease: 'power2.out',
        stagger: 0.08,
        scrollTrigger: { trigger: '.routine', start: 'top 85%', once: true },
      });
    });
  }
}
