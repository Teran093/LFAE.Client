import { Component } from '@angular/core';
import { LegalLayout } from '../../../shared/components/legal/legal-layout/legal-layout';
import { LegalSection } from '../../../shared/components/legal/legal-section/legal-section';

/** The privacy policy of ACIP (Life for All Europe). Legal text, copied from the old site: never rewrite it. */
@Component({
  imports: [LegalLayout, LegalSection],
  selector: 'app-privacy-page',
  styleUrl: './privacy-page.css',
  templateUrl: './privacy-page.html',
})
export class PrivacyPage {}
