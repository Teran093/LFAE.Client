import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmDialog } from './confirm-dialog';

/** A page that uses the dialog, to test the projected text and the inputs as a parent sets them. */
@Component({
  imports: [ConfirmDialog],
  template: `
    <app-confirm-dialog
      heading="Deactivate Ana?"
      confirmLabel="Deactivate"
      busyLabel="Deactivating…"
      [danger]="danger()"
      [busy]="busy()"
      [error]="error()"
      (confirmed)="confirmed = confirmed + 1"
    >
      She can't sign in until an owner reactivates her.
    </app-confirm-dialog>
  `,
})
class Host {
  public readonly dialog = viewChild.required(ConfirmDialog);
  public readonly danger = signal(true);
  public readonly busy = signal(false);
  public readonly error = signal<string | null>(null);
  public confirmed = 0;
}

describe('ConfirmDialog', () => {
  let fixture: ComponentFixture<Host>;
  let host: HTMLElement;

  beforeAll(() => {
    // jsdom has no showModal() or close(): just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    fixture.componentInstance.dialog().open();
    await fixture.whenStable();
  });

  function dialog(): HTMLDialogElement {
    return host.querySelector('dialog')!;
  }

  function buttons(): HTMLButtonElement[] {
    return [...dialog().querySelectorAll('button')];
  }

  /** Presses Esc: the browser fires "cancel", and closes the dialog unless it's prevented. */
  function pressEscape(): boolean {
    const cancel = new Event('cancel', { cancelable: true });
    dialog().dispatchEvent(cancel);
    return !cancel.defaultPrevented;
  }

  it('is an alert dialog named by its heading and described by the projected text', () => {
    expect(dialog().getAttribute('role')).toBe('alertdialog');
    const title = host.querySelector(`#${dialog().getAttribute('aria-labelledby')}`)!;
    const text = host.querySelector(`#${dialog().getAttribute('aria-describedby')}`)!;
    expect(title.textContent).toBe('Deactivate Ana?');
    expect(text.textContent!.trim()).toBe("She can't sign in until an owner reactivates her.");
  });

  it('starts with Cancel, the safe choice, and confirms with a red button', () => {
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['Cancel', 'Deactivate']);
    expect(buttons()[1].classList).toContain('dash-button-danger');
  });

  it('reports the confirmation, and closes on Cancel', async () => {
    buttons()[1].click();
    expect(fixture.componentInstance.confirmed).toBe(1);

    buttons()[0].click();
    await fixture.whenStable();
    expect(dialog().open).toBe(false);
  });

  it('ignores clicks and Esc while busy, without disabling the buttons', async () => {
    fixture.componentInstance.busy.set(true);
    await fixture.whenStable();

    expect(buttons()[1].textContent!.trim()).toBe('Deactivating…');
    expect(buttons().some((b) => b.disabled)).toBe(false);
    buttons()[1].click();
    buttons()[0].click();
    expect(pressEscape()).toBe(false);
    expect(fixture.componentInstance.confirmed).toBe(0);
    expect(dialog().open).toBe(true);
  });

  it('lets Esc close it when idle', () => {
    expect(pressEscape()).toBe(true);
  });

  it('shows an error in its alert region', async () => {
    fixture.componentInstance.error.set('That didn’t work.');
    await fixture.whenStable();

    expect(dialog().querySelector('[role=alert]')!.textContent).toContain('That didn’t work.');
  });
});
