import { Component } from '@angular/core';
import { ButtonLink } from '../../../../../shared/components/button-link/button-link';
import { IconDirective, AppIconName } from '../../../../../shared/directives/icon.directive';

/** Panel pointing to the resources for churches, with an icon for each kind of resource. */
@Component({
  imports: [ButtonLink, IconDirective],
  selector: 'app-home-resources',
  styleUrl: './home-resources.css',
  templateUrl: './home-resources.html',
})
export class HomeResources {
  // TODO: i18n
  protected readonly kinds: { icon: AppIconName; label: string }[] = [
    { icon: 'phosphorMusicNotes', label: 'Hymns and lyrics' },
    { icon: 'phosphorPalette', label: 'Visual identity' },
    { icon: 'phosphorPresentationChart', label: 'Conference materials' },
  ];
}
