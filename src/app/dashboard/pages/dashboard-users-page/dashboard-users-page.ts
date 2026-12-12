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

/** What the status chips show: everyone, active or deactivated users, or those not linked yet. */
export type UserFilter = 'all' | 'active' | 'deactivated' | 'unlinked';

/** The chips, in order. */
// TODO: i18n
const FILTERS: ChipOption<UserFilter>[] = [
  { value: 'all', label: 'Everyone' },
  { value: 'active', label: 'Active' },
  { value: 'deactivated', label: 'Deactivated' },
  // Short, so the chips, the role and the search fit on one line at 1280 px
  { value: 'unlinked', label: 'Not linked' },
];

/** The role select's options, in order. */
// TODO: i18n
const ROLE_FILTERS: { value: UserRole | 'all'; label: string }[] = [
  { value: 'all', label: 'All roles' },
  { value: 'owner', label: 'Owners' },
  { value: 'editor', label: 'Editors' },
  { value: 'contributor', label: 'Contributors' },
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
  protected readonly roleFilters = ROLE_FILTERS;
  /** The signed-in owner's id, to mark their own row "(you)". */
  protected readonly myId = computed(() => this.auth.user()?.id);

  /** The users, or none while loading or after an error (users.value() throws in that state). */
  protected readonly list = computed(() => (this.users.hasValue() ? this.users.value() : []));

  protected readonly filter = signal<UserFilter>('all');
  protected readonly role = signal<UserRole | 'all'>('all');
  protected readonly search = signal('');

  /** Users that match the search (name or email, ignoring case and accents) and the chosen role. */
  protected readonly searched = computed(() => {
    const query = this.normalize(this.search());
    const role = this.role();
    return this.list().filter(
      (u) =>
        (role === 'all' || u.role === role) &&
        (!query ||
          this.normalize(u.displayName).includes(query) ||
          this.normalize(u.email).includes(query)),
    );
  });

  /** The chips, each with how many of the searched users it would show. */
  protected readonly filterOptions = computed(() =>
    FILTERS.map((option) => ({
      ...option,
      count: this.searched().filter((u) => this.matchesFilter(u, option.value)).length,
    })),
  );

  /** The users listed: those that match the search, the role and the pressed chip. */
  protected readonly visibleUsers = computed<DashboardUser[]>(() =>
    this.searched().filter((u) => this.matchesFilter(u, this.filter())),
  );

  /** The search box's text, as typed (trimming and matching belong to `searched`). */
  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected onRole(event: Event): void {
    this.role.set((event.target as HTMLSelectElement).value as UserRole | 'all');
  }

  private matchesFilter(user: DashboardUser, filter: UserFilter): boolean {
    switch (filter) {
      case 'all':
        return true;
      case 'active':
        return user.active;
      case 'deactivated':
        return !user.active;
      case 'unlinked':
        return !user.linkedToGoogle;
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
