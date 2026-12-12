import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { UserRole } from '../../../core/models/current-user';
import { DashboardUser } from '../../../core/models/dashboard-user';
import { Button } from '../../../shared/components/button/button';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { ROLE_LABELS } from '../../role-labels';
import { ChipGroup, ChipOption } from '../../components/chip-group/chip-group';
import { UserFormDialog } from '../../components/user-form-dialog/user-form-dialog';
import { UserAccessDialog } from '../../components/user-access-dialog/user-access-dialog';

/** What the filter chips show: everyone, one role, or the deactivated users. */
export type UserFilter = 'all' | UserRole | 'deactivated';

/** The chips, in order. */
// TODO: i18n
const FILTERS: ChipOption<UserFilter>[] = [
  { value: 'all', label: 'Everyone' },
  { value: 'owner', label: 'Owners' },
  { value: 'editor', label: 'Editors' },
  { value: 'contributor', label: 'Contributors' },
  { value: 'deactivated', label: 'Deactivated' },
];

/** Users page (owners only): who can sign in to the dashboard and with which role. */
@Component({
  imports: [
    DatePipe,
    Button,
    ChipGroup,
    EmptyState,
    IconDirective,
    UserAccessDialog,
    UserFormDialog,
  ],
  selector: 'app-dashboard-users-page',
  templateUrl: './dashboard-users-page.html',
})
export class DashboardUsersPage {
  private readonly auth = inject(AuthService);

  protected readonly users = inject(UserService).users;
  protected readonly roleLabels = ROLE_LABELS;
  /** The signed-in owner's id, to mark their own row "(you)". */
  protected readonly myId = computed(() => this.auth.user()?.id);

  /** The users, or none while loading or after an error (users.value() throws in that state). */
  protected readonly list = computed(() => (this.users.hasValue() ? this.users.value() : []));

  protected readonly filter = signal<UserFilter>('all');
  protected readonly search = signal('');

  /** Users whose name or email contains the search, ignoring case and accents ("joao": "João"). */
  protected readonly searched = computed(() => {
    const query = this.normalize(this.search());
    if (!query) {
      return this.list();
    }
    return this.list().filter(
      (u) =>
        this.normalize(u.displayName).includes(query) || this.normalize(u.email).includes(query),
    );
  });

  /** How many users each chip would show, counting only those that match the search. */
  protected readonly counts = computed<Record<UserFilter, number>>(() => ({
    all: this.searched().length,
    owner: this.searched().filter((u) => this.matchesFilter(u, 'owner')).length,
    editor: this.searched().filter((u) => this.matchesFilter(u, 'editor')).length,
    contributor: this.searched().filter((u) => this.matchesFilter(u, 'contributor')).length,
    deactivated: this.searched().filter((u) => this.matchesFilter(u, 'deactivated')).length,
  }));

  /** The chips, each with how many users it would show. */
  protected readonly filterOptions = computed(() =>
    FILTERS.map((option) => ({ ...option, count: this.counts()[option.value] })),
  );

  /** The users listed: those that match the search and the pressed chip. */
  protected readonly visibleUsers = computed<DashboardUser[]>(() =>
    this.searched().filter((u) => this.matchesFilter(u, this.filter())),
  );

  /** The search box's text, as typed (trimming and matching belong to `searched`). */
  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  /** Role chips show only active users; deactivated ones go under "Deactivated", whatever role. */
  private matchesFilter(user: DashboardUser, filter: UserFilter): boolean {
    switch (filter) {
      case 'all':
        return true;
      case 'deactivated':
        return !user.active;
      default:
        return user.role === filter && user.active;
    }
  }

  /** Text ready to compare: trimmed, lowercase, no accents (NFD splits "ã" into "a" + "~"). */
  private normalize(text: string): string {
    return text
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '');
  }
}
