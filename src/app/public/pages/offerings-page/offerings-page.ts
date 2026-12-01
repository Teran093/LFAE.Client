import { Component, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TextLink } from '../../../shared/components/text-link/text-link';
import { GivingService } from '../../../core/services/giving.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { CopyButton } from '../../../shared/components/copy-button/copy-button';
import { Faq, FaqItem } from '../../../shared/components/faq/faq';
import { PageHeader, PageHeaderImage } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { CONTACT_EMAIL } from '../../layout/site-links';

/** How to make an offering: Stripe, MB WAY and bank transfer, who receives it, and questions. */
@Component({
  imports: [
    NgOptimizedImage,
    PageHeader,
    ButtonLink,
    CopyButton,
    Faq,
    IconDirective,
    RouterLink,
    TextLink,
  ],
  selector: 'app-offerings-page',
  styleUrl: './offerings-page.css',
  templateUrl: './offerings-page.html',
})
export class OfferingsPage {
  protected readonly methods = inject(GivingService).methods;
  protected readonly email = CONTACT_EMAIL;
  protected readonly headerImage: PageHeaderImage = {
    src: '/images/offerings/header.webp',
    // TODO: i18n
    alt: 'Two hands reaching towards each other against an evening sky, with "thank you" written in six languages',
    // The words sit in the right half: keep them in view on narrow screens
    position: '75% center',
  };

  // Translated from the colleague's project (MIGRATION.md, Texts to review)
  // TODO: i18n
  protected readonly faq: FaqItem[] = [
    {
      question: 'What ways are there to make an offering?',
      answer: [
        'You can make an offering online by card or Multibanco (through Stripe), by MB WAY (only in Portugal) or by bank transfer (SEPA). The details are at the top of this page.',
      ],
    },
    {
      question: 'Who receives my offering?',
      answer: [
        'ACIP – Associação Cristã – As Igrejas em Portugal, the legal entity that works publicly as Life for All Europe.',
      ],
    },
    {
      question: 'I have a question about an offering. Who do I ask?',
      answer: [`Write to ${CONTACT_EMAIL}.`],
    },
  ];
}
