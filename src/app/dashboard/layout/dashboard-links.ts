import { UserRole } from '../../core/models/current-user';
import { AppIconName } from '../../shared/directives/icon.directive';

/** One section of the dashboard, as listed in the sidebar and on the home page. */
export interface DashboardLink {
  label: string;
  link: string;
  icon: AppIconName;
  /** One line for the home page: what the person does in this section. */
  description: string;
  /** Who sees it (the same list as its route's roleGuard); everyone when left out. */
  roles?: UserRole[];
}

export interface DashboardLinkGroup {
  label: string;
  links: DashboardLink[];
}

/**
 * Every section of the dashboard, read by the sidebar and the home page so they can't drift apart.
 */
// TODO: i18n
export const DASHBOARD_NAV: DashboardLinkGroup[] = [
  {
    label: 'Content',
    links: [
      {
        label: 'Home',
        link: '/dashboard',
        icon: 'phosphorHouse',
        description: 'A summary of the dashboard.',
      },
      {
        label: 'Events',
        link: '/dashboard/events',
        icon: 'phosphorCalendarBlank',
        description: 'Create and edit the events shown on the website.',
      },
      {
        label: 'Churches',
        link: '/dashboard/churches',
        icon: 'phosphorChurch',
        description: 'Add churches and keep their details up to date.',
      },
      {
        label: 'Invitation letters',
        link: '/dashboard/invitation-letters',
        icon: 'phosphorEnvelopeSimple',
        description: 'Prepare the invitation letters for events.',
      },
    ],
  },
  {
    label: 'Settings',
    links: [
      {
        label: 'Languages and countries',
        link: '/dashboard/languages',
        icon: 'phosphorTranslate',
        description: 'Choose the languages and countries the website uses.',
      },
      {
        label: 'Meeting types',
        link: '/dashboard/meeting-types',
        icon: 'phosphorHandsPraying',
        description: 'Name the kinds of meetings churches can have.',
      },
      {
        label: 'Users',
        link: '/dashboard/users',
        icon: 'phosphorUsers',
        description: 'Decide who can sign in and what they can do.',
        roles: ['owner'],
      },
      {
        label: 'Activity',
        link: '/dashboard/activity',
        icon: 'phosphorClockCounterClockwise',
        description: 'See who changed what, and when.',
        roles: ['owner'],
      },
    ],
  },
];

/** Dev-only playground, listed in the sidebar only in dev mode. */
// TODO: i18n
export const DASHBOARD_DEV_LINK: DashboardLink = {
  label: 'Component demo',
  link: '/dashboard/demo',
  icon: 'phosphorFlask',
  description: 'Try the shared components.',
};

/** The groups with only the links this role may open; groups left empty are dropped. */
export function visibleGroups(
  groups: DashboardLinkGroup[],
  userRole: UserRole | undefined,
): DashboardLinkGroup[] {
  return groups
    .map((group) => ({
      ...group,
      links: group.links.filter(
        (link) => !link.roles || (userRole !== undefined && link.roles.includes(userRole)),
      ),
    }))
    .filter((group) => group.links.length > 0);
}
