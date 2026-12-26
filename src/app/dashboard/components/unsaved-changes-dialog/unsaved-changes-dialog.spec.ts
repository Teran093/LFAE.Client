import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { unsavedChangesGuard } from '../../../core/guards/unsaved-changes.guard';
import { UnsavedChangesService } from '../../../core/services/unsaved-changes.service';
import { UnsavedChangesDialog } from './unsaved-changes-dialog';

const hasChanges = signal(false);

/** A page with something to lose. */
@Component({ template: 'form' })
class FormPage {
  constructor() {
    inject(UnsavedChangesService).watch(() => hasChanges());
  }
}

@Component({ template: 'other' })
class OtherPage {}

/** As the dashboard layout: the page and the dialog side by side. */
@Component({
  imports: [RouterOutlet, UnsavedChangesDialog],
  template: '<router-outlet /><app-unsaved-changes-dialog />',
})
class Shell {}

describe('UnsavedChangesDialog', () => {
  let host: HTMLElement;
  let router: Router;
  let settle: () => Promise<void>;

  beforeAll(() => {
    // jsdom may lack them. As in a browser, closing fires "close". Always replaced (no ??=): the
    // specs share jsdom, and another one may have left a close() without the event
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  });

  beforeEach(async () => {
    hasChanges.set(false);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'form', component: FormPage, canDeactivate: [unsavedChangesGuard] },
          { path: 'other', component: OtherPage },
        ]),
      ],
    });
    const fixture = TestBed.createComponent(Shell);
    host = fixture.nativeElement as HTMLElement;
    // Not whenStable(): it waits for the navigation, which waits for the person
    settle = async () => {
      await new Promise((resolve) => setTimeout(resolve));
      TestBed.tick();
      fixture.detectChanges();
    };
    router = TestBed.inject(Router);
    await router.navigateByUrl('/form');
    await settle();
  });

  function dialog(): HTMLDialogElement | null {
    return host.querySelector('dialog');
  }

  function press(text: string): void {
    [...host.querySelectorAll('button')].find((b) => b.textContent!.trim() === text)!.click();
  }

  /** Closes the tab, and says whether the browser would ask first. */
  function closingAsks(): boolean {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  }

  it('lets go of a page without changes', async () => {
    expect(await router.navigateByUrl('/other')).toBe(true);
    expect(closingAsks()).toBe(false);
  });

  it('asks before leaving a page with changes, and stays with "Keep editing"', async () => {
    hasChanges.set(true);
    const navigation = router.navigateByUrl('/other');
    await settle();
    expect(dialog()?.open).toBe(true);

    press('Keep editing');
    expect(await navigation).toBe(false);
    expect(router.url).toBe('/form');
    expect(dialog()!.open).toBe(false);
  });

  it('stays when the dialog is closed with Esc, and asks again the next time', async () => {
    hasChanges.set(true);
    const navigation = router.navigateByUrl('/other');
    await settle();
    dialog()!.close();
    dialog()!.dispatchEvent(new Event('close'));
    expect(await navigation).toBe(false);

    void router.navigateByUrl('/other');
    await settle();
    expect(dialog()!.open).toBe(true);
  });

  it('leaves when the person says so', async () => {
    hasChanges.set(true);
    const navigation = router.navigateByUrl('/other');
    await settle();
    press('Leave without saving');
    expect(await navigation).toBe(true);
    expect(host.textContent).toContain('other');
    // The form's page is gone, and with it what there was to lose
    expect(closingAsks()).toBe(false);
  });

  it('keeps one question when the person tries to leave twice', async () => {
    hasChanges.set(true);
    const first = router.navigateByUrl('/other');
    await settle();
    const second = router.navigateByUrl('/other?again');
    await settle();
    press('Leave without saving');
    expect(await first).toBe(false);
    expect(await second).toBe(true);
  });

  it('makes the browser ask before closing the tab, only with changes', () => {
    hasChanges.set(true);
    expect(closingAsks()).toBe(true);
    hasChanges.set(false);
    expect(closingAsks()).toBe(false);
  });
});
