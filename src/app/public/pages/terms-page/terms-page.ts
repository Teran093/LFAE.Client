import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LegalLayout } from '../../../shared/components/legal/legal-layout/legal-layout';
import { LegalSection } from '../../../shared/components/legal/legal-section/legal-section';

/** The terms of service of ACIP (Life for All Europe). Legal text, copied from the old site: never rewrite it. */
@Component({
  imports: [LegalLayout, LegalSection, RouterLink],
  selector: 'app-terms-page',
  styleUrl: './terms-page.css',
  templateUrl: './terms-page.html',
})
export class TermsPage {}
