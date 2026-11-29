import { Component } from '@angular/core';
import { LegalLayout, LegalSection } from '../../../shared/components/legal-layout/legal-layout';

// TODO: i18n (labels)
const SECTIONS: LegalSection[] = [
  { id: 'section-1', label: '1. Organization Details' },
  { id: 'section-2', label: '2. What Personal Data We Collect' },
  { id: 'section-3', label: '3. How We Collect Your Data' },
  { id: 'section-4', label: '4. Why We Collect Your Data' },
  { id: 'section-5', label: '5. Legal Basis for Processing' },
  { id: 'section-6', label: '6. How Your Data Is Stored' },
  { id: 'section-7', label: '7. How Long We Keep Your Data' },
  { id: 'section-8', label: '8. Use of Cookies and Trackers' },
  { id: 'section-9', label: '9. Photos and Videos' },
  { id: 'section-10', label: '10. Consent on Registration Forms' },
  { id: 'section-11', label: '11. Children’s Data and Parental Consent' },
  { id: 'section-12', label: '12. Your Data Rights' },
  { id: 'section-13', label: '13. Third Parties' },
  { id: 'section-14', label: '14. Transparency' },
  { id: 'section-15', label: '15. Changes to This Policy' },
];

/** The privacy policy of ACIP (Life for All Europe). Legal text, copied from the old site: never rewrite it. */
@Component({
  imports: [LegalLayout],
  selector: 'app-privacy-page',
  styleUrl: './privacy-page.css',
  templateUrl: './privacy-page.html',
})
export class PrivacyPage {
  protected readonly sections = SECTIONS;
}
