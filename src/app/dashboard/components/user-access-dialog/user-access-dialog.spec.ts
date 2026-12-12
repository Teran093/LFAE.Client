import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { UserAccessDialog } from './user-access-dialog';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AppError } from '../../../core/errors/app-error';
import { DashboardUser } from '../../../core/models/dashboard-user';

/** An active editor already linked to Google. */
const ANA: DashboardUser = {
  id: '2',
  email: 'ana@example.com',
  displayName: 'Ana Ruiz',
  role: 'editor',
  active: true,
  linkedToGoogle: true,
  lastLoginAt: null,
  createdAt: '2026-12-12T10:00:00Z',
};
/** The signed-in owner. */
const ME: DashboardUser = { ...ANA, id: '1', displayName: 'Test Owner', role: 'owner' };

describe('UserAccessDialog', () => {
  let fixture: ComponentFixture<UserAccessDialog>;
  let host: HTMLElement;
  let update: ReturnType<typeof vi.fn>;
  let revokeSessions: ReturnType<typeof vi.fn>;
  let unlinkGoogle: ReturnType<typeof vi.fn>;
  let success: ReturnType<typeof vi.fn>;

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
    update = vi.fn();
    revokeSessions = vi.fn();
    unlinkGoogle = vi.fn();
    success = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: UserService, useValue: { update, revokeSessions, unlinkGoogle } },
        { provide: AuthService, useValue: { user: signal({ id: ME.id }) } },
        { provide: NotificationService, useValue: { success } },
      ],
    });
    fixture = TestBed.createComponent(UserAccessDialog);
    host = fixture.nativeElement as HTMLElement;
    await open(ANA);
  });

  async function open(user: DashboardUser): Promise<void> {
    fixture.componentInstance.close();
    fixture.componentInstance.open(user);
    await fixture.whenStable();
  }

  function dialog(): HTMLDialogElement {
    return host.querySelector('dialog')!;
  }

  function confirmDialog(): HTMLDialogElement {
    return host.querySelector('app-confirm-dialog dialog')!;
  }

  function button(text: string): HTMLButtonElement | undefined {
    return [...host.querySelectorAll('button')].find((b) => b.textContent!.trim() === text);
  }

  /** Clicks an action, then the confirmation's last button (confirm). */
  async function runAction(text: string): Promise<void> {
    button(text)!.click();
    await fixture.whenStable();
    [...confirmDialog().querySelectorAll('button')].at(-1)!.click();
    await fixture.whenStable();
  }

  it('lists only the actions that apply, the one that takes access away last', async () => {
    const titles = () => [...host.querySelectorAll('h3')].map((h) => h.textContent!.trim());
    expect(titles()).toEqual(['Sign out everywhere', 'Unlink Google', 'Deactivate']);

    await open({ ...ANA, active: false, linkedToGoogle: false });
    expect(titles()).toEqual(['Reactivate']);
  });

  it('deactivates after the confirmation, closes both dialogs and says so', async () => {
    update.mockReturnValue(of({ ...ANA, active: false }));

    button('Deactivate')!.click();
    await fixture.whenStable();
    expect(confirmDialog().open).toBe(true);
    expect(update).not.toHaveBeenCalled();

    [...confirmDialog().querySelectorAll('button')].at(-1)!.click();
    await fixture.whenStable();

    expect(update).toHaveBeenCalledWith('2', { active: false });
    expect(success).toHaveBeenCalledWith('Ana Ruiz was deactivated.');
    expect(confirmDialog().open).toBe(false);
    expect(dialog().open).toBe(false);
  });

  it('calls the right endpoint for each action', async () => {
    revokeSessions.mockReturnValue(of(null));
    unlinkGoogle.mockReturnValue(of(null));

    await runAction('Sign out');
    expect(revokeSessions).toHaveBeenCalledWith('2');

    await open(ANA);
    await runAction('Unlink');
    expect(unlinkGoogle).toHaveBeenCalledWith('2');
  });

  it('keeps the confirmation open with the reason when the action fails', async () => {
    const error = new AppError('Last owner', 'LAST_ACTIVE_OWNER');
    update.mockReturnValue(throwError(() => error));

    await runAction('Deactivate');

    expect(confirmDialog().querySelector('[role=alert]')!.textContent).toContain(
      'At least one owner has to stay active.',
    );
    expect(confirmDialog().open).toBe(true);
    expect(error.isHandled).toBe(true);
    expect(success).not.toHaveBeenCalled();
  });

  it('offers no actions on your own account', async () => {
    await open(ME);

    expect(button('Deactivate')).toBeUndefined();
    expect(host.textContent).toContain("You can't change your own access.");
  });
});
