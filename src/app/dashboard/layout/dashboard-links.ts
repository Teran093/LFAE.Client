import { AppIconName } from '../../shared/directives/icon.directive';

/** One section of the dashboard, as listed in the sidebar and on the home page. */
export interface DashboardLink {
  label: string;
  link: string;
  icon: AppIconName;
  /** One line for the home page: what the person does in this section. */
  description: string;
  /** Only owners see it. */
  ownerOnly?: boolean;
}

export interface DashboardLinkGroup {
  label: string;
  links: DashboardLink[];
}

/**
 * Every section of the dashboard, read by the sidebar and the home page so they can't drift apart.
 * TODO: hide the ownerOnly links from editors and contributors once the signed-in user is loaded.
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
        label: 'Users',
        link: '/dashboard/users',
        icon: 'phosphorUsers',
        description: 'Decide who can sign in and what they can do.',
        ownerOnly: true,
      },
      {
        label: 'Activity',
        link: '/dashboard/activity',
        icon: 'phosphorClockCounterClockwise',
        description: 'See who changed what, and when.',
        ownerOnly: true,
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
