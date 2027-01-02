import { Component, computed, input, output } from '@angular/core';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { PhotoDraft } from '../church-photos/church-photos-model';
import { CoverPreview } from '../cover-preview/cover-preview';
import { CoverSubject } from '../photo-framing-dialog/photo-framing-dialog';

/** The cover of a church or an event with its buttons. It changes nothing: the parent does. */
@Component({
  imports: [Button, CoverPreview, IconDirective],
  selector: 'app-cover-card',
  templateUrl: './cover-card.html',
  host: { class: 'flex flex-col items-start gap-4' },
})
export class CoverCard {
  public readonly subject = input.required<CoverSubject>();
  public readonly cover = input.required<PhotoDraft | null>();
  /** It has something the API doesn't have yet. */
  public readonly pending = input(false);
  /** What to say while there is none. */
  public readonly emptyText = input.required<string>();

  /** To add one, or another in its place. */
  public readonly chooseWanted = output<void>();
  public readonly framingWanted = output<PhotoDraft>();
  public readonly textsWanted = output<PhotoDraft>();
  public readonly removed = output<PhotoDraft>();

  /** The description in the default language, which comes first. */
  protected readonly altText = computed(() => this.cover()?.translations[0]?.altText);
}
