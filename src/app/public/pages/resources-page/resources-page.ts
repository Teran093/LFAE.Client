import { Component, computed, inject } from '@angular/core';
import { ResourceCategory } from '../../../core/models/resource';
import { ResourceService } from '../../../core/services/resource.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { AppIconName, IconDirective } from '../../../shared/directives/icon.directive';

/** The groups, in page order. "Tools" was "Programs" in the colleague's project (MIGRATION.md). */
// TODO: i18n (labels)
const GROUPS: { category: ResourceCategory; label: string; icon: AppIconName }[] = [
  { category: 'utilities', label: 'Utilities', icon: 'phosphorPalette' },
  { category: 'music', label: 'Music and hymns', icon: 'phosphorMusicNotes' },
  { category: 'tools', label: 'Tools', icon: 'phosphorToolbox' },
  { category: 'conferences', label: 'Conferences', icon: 'phosphorPresentationChart' },
];

/** Downloadable material in Google Drive folders, grouped by category. */
@Component({
  imports: [PageHeader, IconDirective, EmptyState],
  selector: 'app-resources-page',
  styleUrl: './resources-page.css',
  templateUrl: './resources-page.html',
})
export class ResourcesPage {
  private readonly resources = inject(ResourceService).all;

  /** Each group with its folders; empty groups are left out. */
  protected readonly groups = computed(() =>
    GROUPS.map((group) => ({
      ...group,
      items: this.resources().filter((resource) => resource.category === group.category),
    })).filter((group) => group.items.length),
  );
}
