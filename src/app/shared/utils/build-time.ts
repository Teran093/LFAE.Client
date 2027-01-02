import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID, REQUEST } from '@angular/core';

/**
 * True while pages like Contact us are written once, at build time, and later served to everyone.
 * Data asked for then would stay in the page until the next build, so there only the browser should
 * ask for it. At build time there is no visitor's request. Call it where `inject()` works.
 */
export function injectIsBuildTime(): boolean {
  return !isPlatformBrowser(inject(PLATFORM_ID)) && !inject(REQUEST, { optional: true });
}
