import { Component } from '@angular/core';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { PageHeader } from '../../../shared/components/page-header/page-header';

/** Photo albums from the ministry's Google Drive. TODO: build it (out of scope for now) */
@Component({
  imports: [PageHeader, EmptyState],
  selector: 'app-photo-gallery-page',
  styleUrl: './photo-gallery-page.css',
  templateUrl: './photo-gallery-page.html',
})
export class PhotoGalleryPage {}
