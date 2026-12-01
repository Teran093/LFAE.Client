import { AppIconName } from '../../shared/directives/icon.directive';

/*
 * Links shared by the navbar, the mobile menu and the footer, so the three menus can't drift
 * apart. Links that start with http(s) are external and open in a new tab (see utils/link.ts).
 */

/** A link in a menu. `description` is an optional second line (dropdown panels). */
export interface SiteLink {
  label: string;
  link: string;
  description?: string;
}

/** A top-level menu entry: a plain link, or a group whose links open in a dropdown. */
export type NavItem = NavLink | NavGroup;

/** A top-level entry that goes straight to a page. */
export interface NavLink extends SiteLink {
  kind: 'link';
}

/** A top-level entry that opens a panel with its links. */
export interface NavGroup {
  kind: 'group';
  label: string;
  children: SiteLink[];
}

export const IMMERSION_URL =
  'https://oquetemosvistoeouvido.com.br/category/imersao/imersao-ingles/';
export const CONTACT_EMAIL = 'staff@lifeforall-europe.org';

// TODO: i18n (labels and descriptions)
const PROGRAMS: SiteLink[] = [
  {
    label: 'CEAPE',
    link: '/ceape',
    description: 'Missionary training in Torres Vedras, Portugal.',
  },
  { label: 'Immersion', link: IMMERSION_URL, description: 'Daily devotionals' },
];

// TODO: i18n (labels)
const MINISTRY: SiteLink[] = [
  { label: 'About us', link: '/about' },
  { label: 'Statement of faith', link: '/about/beliefs' },
  { label: 'Contact us', link: '/contact-us' },
  { label: 'Resources', link: '/resources' },
];

/**
 * Main navigation, few items on purpose (older visitors). Churches first: the main goal.
 * Programs is a page of its own; the ministry's pages share one panel (MIGRATION.md).
 */
export const MAIN_NAV: NavItem[] = [
  { kind: 'link', label: 'Churches', link: '/churches' },
  { kind: 'link', label: 'Events', link: '/events' },
  { kind: 'link', label: 'Programs', link: '/programs' },
  { kind: 'link', label: 'Gallery', link: '/photo-gallery' },
  { kind: 'group', label: 'The ministry', children: MINISTRY },
];

/** Footer link columns. */
// TODO: i18n (headings and labels)
export const FOOTER_COLUMNS: { heading: string; links: SiteLink[] }[] = [
  {
    heading: 'Explore',
    links: [
      { label: 'Churches', link: '/churches' },
      { label: 'Events', link: '/events' },
      { label: 'Resources', link: '/resources' },
      { label: 'Gallery', link: '/photo-gallery' },
    ],
  },
  { heading: 'Programs', links: PROGRAMS },
  {
    heading: 'The ministry',
    links: [
      { label: 'About us', link: '/about' },
      { label: 'Statement of faith', link: '/about/beliefs' },
      { label: 'Contact us', link: '/contact-us' },
      { label: 'Privacy policy', link: '/privacy' },
      { label: 'Terms of service', link: '/terms' },
    ],
  },
];

/** The ministry's channels: following them is a recurring call to action. */
export const SOCIAL_LINKS: (SiteLink & { icon: AppIconName })[] = [
  { label: 'YouTube', link: 'https://www.youtube.com/@lifeforall-europe', icon: 'simpleYoutube' },
  {
    label: 'Spotify',
    link: 'https://open.spotify.com/show/7omrpEfEN794JONo8jfQpV',
    icon: 'simpleSpotify',
  },
  {
    label: 'Instagram',
    link: 'https://www.instagram.com/life.for.all.europe',
    icon: 'simpleInstagram',
  },
];

export const PARTNER_LINKS: SiteLink[] = [
  { label: 'Editora Árvore da Vida', link: 'https://arvoredavida.org.br' },
  { label: 'Instituto Vida Para Todos', link: 'https://institutovidaparatodos.org.br' },
];
