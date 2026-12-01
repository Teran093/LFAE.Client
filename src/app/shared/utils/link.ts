/**
 * How a link must be rendered: `external` (http/https, opens in a new tab), `handoff`
 * (mailto:/tel:, opens the visitor's email or phone app) or `route` (an app route for routerLink).
 */
export type LinkKind = 'external' | 'handoff' | 'route';

/** Tells link components how to render a URL, so every link follows the same rule. */
export function linkKind(url: string): LinkKind {
  if (/^https?:\/\//.test(url)) {
    return 'external';
  }
  // routerLink would turn mailto:/tel: into a broken app path
  if (/^(mailto|tel):/.test(url)) {
    return 'handoff';
  }
  return 'route';
}
