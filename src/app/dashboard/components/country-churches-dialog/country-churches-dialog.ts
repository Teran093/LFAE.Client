import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { CountrySummary } from '../../../core/models/country';
import { CountryService } from '../../../core/services/country.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';

/** Lists the churches in a country, the ones that keep it from being deleted. */
@Component({
  imports: [Button, IconDirective],
  selector: 'app-country-churches-dialog',
  templateUrl: './country-churches-dialog.html',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class CountryChurchesDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** The country being shown; null until the dialog opens for the first time. */
  protected readonly country = signal<CountrySummary | null>(null);
  /** Its churches: choosing a country in `open` is what sends the request. */
  protected readonly detail = inject(CountryService).detailResource(() => this.country()?.code);

  /** The churches, or none while loading or after an error (detail.value() throws in that state). */
  protected readonly churches = computed(() => {
    if (!this.detail.hasValue()) {
      return [];
    }
    return this.detail.value().usedBy;
  });

  /** Only called from a click, so it never runs on the server. */
  public open(country: CountrySummary): void {
    const isSameCountry = this.country()?.code === country.code;
    this.country.set(country);
    if (isSameCountry) {
      // Same code, so the resource sees no change; its churches may have changed since
      this.detail.reload();
    }
    this.dialog().nativeElement.showModal();
  }

  public close(): void {
    this.dialog().nativeElement.close();
  }
}
