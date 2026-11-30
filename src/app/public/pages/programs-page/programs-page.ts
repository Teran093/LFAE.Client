import { Component, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProgramService } from '../../../core/services/program.service';
import { PageHeader, PageHeaderImage } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';

/** The ministry's programs as a list that opens in place, with IVPT's texts and logos. */
@Component({
  imports: [NgOptimizedImage, RouterLink, PageHeader, IconDirective],
  selector: 'app-programs-page',
  styleUrl: './programs-page.css',
  templateUrl: './programs-page.html',
})
export class ProgramsPage {
  protected readonly programs = inject(ProgramService).all;
  /** Faded logos of the programs: decorative, the list below names them all. */
  protected readonly headerImage: PageHeaderImage = {
    src: '/images/programs/header.webp',
    alt: '',
    position: '72% center',
  };

  protected isExternal(url: string): boolean {
    return /^https?:\/\//.test(url);
  }
}
