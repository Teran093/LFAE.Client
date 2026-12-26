import { DatePipe } from '@angular/common';
import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChurchCountry } from '../../../core/models/church';
import { DashboardChurchSummary } from '../../../core/models/dashboard-church';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { Button } from '../../../shared/components/button/button';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { reloadOnReturn } from '../../../shared/utils/reload-on-return';
import { canEditChurches } from '../../../shared/utils/roles';
import { searchText } from '../../../shared/utils/search-text';
import { MoveToTrashDialog } from '../../components/move-to-trash-dialog/move-to-trash-dialog';

const ALL_COUNTRIES = 'all';

/** The churches on the website. Everyone reads them; owners and editors add and change them. */
@Component({
  imports: [Button, ButtonLink, DatePipe, EmptyState, IconDirective, MoveToTrashDialog, RouterLink],
  selector: 'app-dashboard-churches-page',
  templateUrl: './dashboard-churches-page.html',
})
export class DashboardChurchesPage {
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private readonly trashDialog = viewChild(MoveToTrashDialog);
  private readonly searchBox = viewChild<ElementRef<HTMLInputElement>>('searchBox');
  private readonly auth = inject(AuthService);

  protected readonly churches = inject(DashboardChurchService).churches;
  protected readonly allCountries = ALL_COUNTRIES;

  /** These only decide what to show: the API checks the role on every request. */
  protected readonly isOwner = computed(() => this.auth.user()?.role === 'owner');
  protected readonly canEdit = computed(() => canEditChurches(this.auth.user()?.role));

  /**
   * Moved to the trash here: hidden at once, without waiting for the list to load again. It holds
   * the objects, not their ids: a new list brings new objects, so a restored church shows again.
   */
  private readonly gone = signal<readonly DashboardChurchSummary[]>([]);

  /** The churches, or none while loading or after an error (value() throws in that state). */
  protected readonly list = computed(() => {
    const churches = this.churches.hasValue() ? this.churches.value() : [];
    return churches.filter((church) => !this.gone().includes(church));
  });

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
    reloadOnReturn(this.churches);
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

  protected askToMove(church: DashboardChurchSummary): void {
    this.trashDialog()?.open(church);
  }

  protected onMovedToTrash(id: string): void {
    const moved = this.list().filter((church) => church.id === id);
    this.gone.update((churches) => [...churches, ...moved]);
    // The pressed button goes with its church, so the keyboard focus needs another place
    this.title().nativeElement.focus();
  }

  /** `query` is already normalized; an empty one matches every church. */
  private matchesSearch(church: DashboardChurchSummary, query: string): boolean {
    const texts = [church.name, church.city, church.localizedCity ?? ''];
    return texts.some((text) => searchText(text).includes(query));
  }
}
