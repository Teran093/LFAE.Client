import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LegalLayout, LegalSection } from '../../../shared/components/legal-layout/legal-layout';

// TODO: i18n (labels)
const SECTIONS: LegalSection[] = [
  { id: 'section-1', label: '1. Who We Are' },
  { id: 'section-2', label: '2. Services We Provide' },
  { id: 'section-3', label: '3. Eligibility & Minors' },
  { id: 'section-4', label: '4. User Responsibilities' },
  { id: 'section-5', label: '5. Event Registration and Payment' },
  { id: 'section-6', label: '6. Registration of Multiple Participants' },
  { id: 'section-7', label: '7. Right of Withdrawal (EU Consumer Rights)' },
  { id: 'section-8', label: '8. Cancellation and Refunds' },
  { id: 'section-9', label: '9. Limitation of Liability' },
  { id: 'section-10', label: '10. Intellectual Property' },
  { id: 'section-11', label: '11. Personal Data and Privacy' },
  { id: 'section-12', label: '12. Modifications to These Terms' },
  { id: 'section-13', label: '13. Governing Law and Jurisdiction' },
  { id: 'section-14', label: '14. Disclaimers' },
  { id: 'section-15', label: '15. Contact Information' },
];

/** The terms of service of ACIP (Life for All Europe). Legal text, copied from the old site: never rewrite it. */
@Component({
  imports: [LegalLayout, RouterLink],
  selector: 'app-terms-page',
  styleUrl: './terms-page.css',
  templateUrl: './terms-page.html',
})
export class TermsPage {
  protected readonly sections = SECTIONS;
}
