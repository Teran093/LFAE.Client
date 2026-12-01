import { Component, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { PhotoAlbumService } from '../../../core/services/photo-album.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';

/** The conferences' photo albums; each card opens its Google Drive folder. */
@Component({
  imports: [PageHeader, EmptyState, NgOptimizedImage, IconDirective],
  selector: 'app-photo-gallery-page',
  styleUrl: './photo-gallery-page.css',
  templateUrl: './photo-gallery-page.html',
})
export class PhotoGalleryPage {
  protected readonly albums = inject(PhotoAlbumService).albums;
}
