import { isPlatformBrowser } from '@angular/common';
import { DestroyRef, DOCUMENT, effect, inject, PLATFORM_ID, ResourceRef } from '@angular/core';

/** A shorter absence (a quick look at another tab) reloads nothing. */
const MIN_ABSENCE_MS = 60_000;

/**
 * Loads these lists again when the person comes back to the tab after a while, in case someone
 * else changed them. Call it in a page's constructor. Never use it for data being edited: the
 * new data would replace what the person typed.
 */
export function reloadOnReturn(...resources: ResourceRef<unknown>[]): void {
  // The server has no tabs to come back to
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    return;
  }
  const document = inject(DOCUMENT);
  const reloads = resources.map((resource) => quietReload(resource));
  let hiddenAt: number | null = null;

  const onVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now();
      return;
    }
    const wasLong = hiddenAt !== null && Date.now() - hiddenAt >= MIN_ABSENCE_MS;
    hiddenAt = null;
    // With a dialog open, the person is in the middle of something: leave the page as it is
    if (wasLong && !document.querySelector('dialog[open]')) {
      reloads.forEach((reload) => reload());
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);
  inject(DestroyRef).onDestroy(() =>
    document.removeEventListener('visibilitychange', onVisibilityChange),
  );
}

/**
 * A reload that keeps the old value when it fails. The person didn't ask for it, so an error must
 * not take away the list they were reading.
 */
function quietReload(resource: ResourceRef<unknown>): () => void {
  let kept: { value: unknown } | null = null;

  effect(() => {
    const status = resource.status();
    if (status === 'reloading') {
      return;
    }
    if (status === 'error' && kept) {
      resource.set(kept.value);
    }
    kept = null;
  });

  return () => {
    // After an error there is nothing to keep (and value() would throw)
    const old = resource.hasValue() ? { value: resource.value() } : null;
    if (resource.reload()) {
      kept = old;
    }
  };
}
