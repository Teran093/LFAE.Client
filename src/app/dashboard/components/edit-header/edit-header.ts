import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';

/**
 * The top of a page that edits one thing: back to the list, its name and the save button, always in
 * view. Place it before the page's `.dash-page`, outside the form.
 */
@Component({
  imports: [Button, IconDirective, RouterLink],
  selector: 'app-edit-header',
  templateUrl: './edit-header.html',
  // z-10: over the page's own positioned elements; dialogs and menus open above it
  host: { class: 'sticky top-0 z-10 block border-b border-line bg-page' },
})
export class EditHeader {
  public readonly heading = input.required<string>();
  public readonly backLink = input.required<string>();
  public readonly backLabel = input.required<string>();
  /** The id of the <form> to submit; null when there is nothing to save: no button then. */
  public readonly formId = input<string | null>(null);
  /** What the button says. */
  public readonly label = input('Save'); // TODO: i18n
  /** While it saves: the button waits. */
  public readonly busy = input(false);
  /** "Unsaved changes", or how the saving goes. */
  public readonly status = input('');
}
