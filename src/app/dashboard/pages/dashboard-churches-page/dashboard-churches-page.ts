import { DatePipe } from '@angular/common';
import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChurchCountry, DashboardChurchSummary } from '../../../core/models/dashboard-church';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { Button } from '../../../shared/components/button/button';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { canEditChurches } from '../../../shared/utils/roles';
import { searchText } from '../../../shared/utils/search-text';

const ALL_COUNTRIES = 'all';

/** The churches on the website. Everyone reads them; owners and editors add and change them. */
@Component({
  imports: [Button, ButtonLink, DatePipe, EmptyState, IconDirective, RouterLink],
  selector: 'app-dashboard-churches-page',
  templateUrl: './dashboard-churches-page.html',
})
export class DashboardChurchesPage {
  private readonly searchBox = viewChild<ElementRef<HTMLInputElement>>('searchBox');
  private readonly auth = inject(AuthService);

  protected readonly churches = inject(DashboardChurchService).churches;
  protected readonly allCountries = ALL_COUNTRIES;

  /** These only decide what to show: the API checks the role on every request. */
  protected readonly isOwner = computed(() => this.auth.user()?.role === 'owner');
  protected readonly canEdit = computed(() => canEditChurches(this.auth.user()?.role));

  /** The churches, or none while loading or after an error (value() throws in that state). */
  protected readonly list = computed(() => (this.churches.hasValue() ? this.churches.value() : []));

  protected readonly search = signal('');
  private readonly chosenCountry = signal(ALL_COUNTRIES);

  /** The countries that have churches, in the list's order (by name). */
  protected readonly countries = computed(() => {
    const byCode = new Map<string, ChurchCountry>();
    for (const church of this.list()) {
      byCode.set(church.country.code, church.country);
    }
    return [...byCode.values()];
  });

  /** The chosen country's code, or all of them once its last church is gone. */
  protected readonly country = computed(() => {
    const chosen = this.chosenCountry();
    const stillThere = this.countries().some((country) => country.code === chosen);
    return stillThere ? chosen : ALL_COUNTRIES;
  });

  /** The churches in the chosen country that match the search. */
  protected readonly visibleChurches = computed(() => {
    const query = searchText(this.search());
    const country = this.country();
    return this.list().filter((church) => {
      const countryMatches = country === ALL_COUNTRIES || church.country.code === country;
      return countryMatches && this.matchesSearch(church, query);
    });
  });

  constructor() {
    // The service keeps its list while the app is open, so another page or person may have changed
    // it. This does nothing the first time, while the list is still loading.
    this.churches.reload();
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected onCountry(event: Event): void {
    this.chosenCountry.set((event.target as HTMLSelectElement).value);
  }

  protected clearFilters(): void {
    this.search.set('');
    this.chosenCountry.set(ALL_COUNTRIES);
    // The pressed button disappears, so the keyboard focus needs another place
    this.searchBox()?.nativeElement.focus();
  }

  /** `query` is already normalized; an empty one matches every church. */
  private matchesSearch(church: DashboardChurchSummary, query: string): boolean {
    const texts = [church.name, church.city, church.localizedCity ?? ''];
    return texts.some((text) => searchText(text).includes(query));
  }
}
