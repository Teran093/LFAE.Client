import { DestroyRef, inject, Service, signal } from '@angular/core';

/**
 * Knows whether the open page has something typed and not saved, and asks before losing it. The
 * question itself is shown by UnsavedChangesDialog, in the dashboard's layout.
 */
@Service()
export class UnsavedChangesService {
  /** Set by the open page; null when it has no form. */
  private check: (() => boolean) | null = null;
  /** Gives the answer to whoever is waiting for it. */
  private resolve: ((leave: boolean) => void) | null = null;

  private readonly asking = signal(false);
  /** True while the person decides. */
  public readonly isAsking = this.asking.asReadonly();

  /** For pages with a form: call it in the constructor. It is forgotten when the page closes. */
  public watch(hasChanges: () => boolean): void {
    this.check = hasChanges;
    inject(DestroyRef).onDestroy(() => {
      // The next page may already have set its own
      if (this.check === hasChanges) {
        this.check = null;
      }
    });
  }

  public hasChanges(): boolean {
    return this.check?.() ?? false;
  }

  /** Whether the page can be left: at once without changes, otherwise once the person answers. */
  public canLeave(): boolean | Promise<boolean> {
    if (!this.hasChanges()) {
      return true;
    }
    // Trying to leave again (the browser's "back") replaces the earlier attempt
    this.resolve?.(false);
    this.asking.set(true);
    return new Promise((resolve) => (this.resolve = resolve));
  }

  /** The person's answer. It does nothing when no one is waiting. */
  public answer(leave: boolean): void {
    this.resolve?.(leave);
    this.resolve = null;
    this.asking.set(false);
  }
}
