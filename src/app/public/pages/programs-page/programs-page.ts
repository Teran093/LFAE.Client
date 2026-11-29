import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { IMMERSION_URL } from '../../layout/site-links';

/**
 * The ministry's programs: CEAPE and Immersion, with the texts already approved for the home.
 * TODO: content and design to follow (the colleague's instructions, MIGRATION.md)
 */
@Component({
  imports: [NgOptimizedImage, RouterLink, PageHeader],
  selector: 'app-programs-page',
  styleUrl: './programs-page.css',
  templateUrl: './programs-page.html',
})
export class ProgramsPage {
  protected readonly immersionUrl = IMMERSION_URL;
}
