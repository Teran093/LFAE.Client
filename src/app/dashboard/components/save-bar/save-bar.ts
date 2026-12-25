import { Component, input } from '@angular/core';
import { Button } from '../../../shared/components/button/button';

/**
 * The save button of a long page, always in view at the bottom. It goes at the end of the page,
 * outside the form, and says whether there is something to save or what went wrong.
 */
@Component({
  imports: [Button],
  selector: 'app-save-bar',
  templateUrl: './save-bar.html',
  // z-10: over the page's own positioned elements; dialogs and menus open above it
  host: { class: 'sticky bottom-0 z-10 block pb-4' },
})
export class SaveBar {
  /** The id of the <form> to submit. */
  public readonly formId = input.required<string>();
  public readonly label = input.required<string>();
  /** While it saves: the button waits. */
  public readonly busy = input(false);
  /** "Unsaved changes", or how the saving goes. */
  public readonly status = input('');
  public readonly error = input<string | null>(null);
}
