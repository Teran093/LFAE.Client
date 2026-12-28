import { Component, computed, signal } from '@angular/core';
import { Button } from '../../../shared/components/button/button';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { Select } from '../../../shared/components/select/select';
import { SelectOption } from '../../../shared/components/select-option/select-option';
import { Checkbox } from '../../../shared/components/checkbox/checkbox';
import { VariantSize, VariantStyle } from '../../../shared/models/variants.types';
import {
  Crumb,
  PageHeader,
  PageHeaderImage,
} from '../../../shared/components/page-header/page-header';
import { Faq, FaqItem } from '../../../shared/components/faq/faq';
import { form, FormField } from '@angular/forms/signals';
import { DateField } from '../../components/date-field/date-field';
import { TimeField } from '../../components/time-field/time-field';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';

/** Dev-only playground for the shared components (not part of the product). */
@Component({
  imports: [
    Button,
    ButtonLink,
    Select,
    SelectOption,
    Checkbox,
    PageHeader,
    Faq,
    EmptyState,
    DateField,
    TimeField,
    FormField,
  ],
  selector: 'app-demo',
  templateUrl: './demo.html',
})
export class Demo {
  protected disable = signal<boolean>(false);
  protected outline = signal<boolean>(false);
  protected size = signal<VariantSize>('medium');
  protected variant = signal<VariantStyle>('primary');

  protected checkboxValue = signal<boolean>(false);
  /** Shows the inner-page header with its photo or without it. */
  protected headerPhoto = signal<boolean>(false);
  protected place = signal<string | undefined>(undefined);

  /** The dashboard's date and time fields. */
  protected readonly moment = form(signal({ day: '', time: '' }));

  protected readonly sampleCrumbs: Crumb[] = [{ label: 'Parent page', link: '/' }];
  protected readonly sampleImage: PageHeaderImage = {
    src: '/images/home/vision-youth-reading.webp',
    alt: 'Young people reading together',
  };
  protected readonly sampleFaq: FaqItem[] = [
    { question: 'First sample question?', answer: ['A one-paragraph sample answer.'] },
    {
      question: 'Second sample question with a longer text that may wrap on phones?',
      answer: ['First paragraph of a sample answer.', 'Second paragraph of a sample answer.'],
    },
  ];

  /** Background behind the previews: navy for surface (meant for dark backgrounds), a tint for outlines. */
  protected previewClasses = computed(() => {
    if (this.variant() === 'surface') {
      return 'bg-primary -ml-2 px-2';
    }
    return this.outline() ? 'bg-primary/25 -ml-2 px-2' : '';
  });
}
