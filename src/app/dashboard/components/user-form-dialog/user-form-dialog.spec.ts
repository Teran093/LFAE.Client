import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { UserFormDialog } from './user-form-dialog';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { AppError } from '../../../core/errors/app-error';
import { CreateUserRequest, DashboardUser } from '../../../core/models/dashboard-user';

const NEW_USER: DashboardUser = {
  id: '9',
  email: 'ana@example.com',
  displayName: 'Ana Ruiz',
  role: 'editor',
  active: true,
  linkedToGoogle: false,
  lastLoginAt: null,
  createdAt: '2026-12-12T10:00:00Z',
};

const ME: DashboardUser = {
  ...NEW_USER,
  id: '1',
  displayName: 'Test Owner',
  role: 'owner',
  linkedToGoogle: true,
};
/** An editor already linked to Google. */
const ANA: DashboardUser = { ...NEW_USER, id: '2', linkedToGoogle: true };

describe('UserFormDialog', () => {
  let fixture: ComponentFixture<UserFormDialog>;
  let host: HTMLElement;
  let create: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let revokeSessions: ReturnType<typeof vi.fn>;
  let unlinkGoogle: ReturnType<typeof vi.fn>;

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
    create = vi.fn();
    update = vi.fn();
    revokeSessions = vi.fn();
    unlinkGoogle = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: UserService, useValue: { create, update, revokeSessions, unlinkGoogle } },
        // The signed-in owner, to tell their own account apart
        { provide: AuthService, useValue: { user: signal({ id: ME.id }) } },
      ],
    });
    fixture = TestBed.createComponent(UserFormDialog);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    fixture.componentInstance.open();
    await fixture.whenStable();
  });

  function input(id: string): HTMLInputElement {
    return host.querySelector<HTMLInputElement>(`#${id}`)!;
  }

  function type(id: string, value: string): void {
    input(id).value = value;
    input(id).dispatchEvent(new Event('input'));
  }

  function fillValidForm(): void {
    type('user-name', 'Ana Ruiz');
    type('user-email', 'ana@example.com');
  }

  async function submitForm(): Promise<void> {
    host.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  function dialog(): HTMLDialogElement {
    return host.querySelector('dialog')!;
  }

  it('opens empty, with Editor checked and the focus on the name', () => {
    expect(dialog().open).toBe(true);
    expect(input('user-name').value).toBe('');
    const checked = host.querySelector<HTMLInputElement>('input[type=radio]:checked')!;
    expect(checked.value).toBe('editor');
    expect(document.activeElement).toBe(input('user-name'));
  });

  it('shows no errors until the user tries to send', async () => {
    expect(host.querySelector('#user-name-error')).toBeNull();

    await submitForm();

    expect(host.querySelector('#user-name-error')!.textContent).toContain('Enter their name.');
    expect(host.querySelector('#user-email-error')!.textContent).toContain(
      'Enter their email address.',
    );
    expect(input('user-name').getAttribute('aria-describedby')).toBe('user-name-error');
    expect(create).not.toHaveBeenCalled();
  });

  it('treats a name of only spaces as empty', async () => {
    type('user-name', '   ');
    await submitForm();

    expect(host.querySelector('#user-name-error')!.textContent).toContain('Enter their name.');
  });

  it('sends the form, says who was added and closes', async () => {
    create.mockReturnValue(new Subject<DashboardUser>());
    const done = vi.fn();
    fixture.componentInstance.done.subscribe(done);
    fillValidForm();
    host.querySelector<HTMLInputElement>('input[value=contributor]')!.click();
    await submitForm();

    expect(create).toHaveBeenCalledWith({
      displayName: 'Ana Ruiz',
      email: 'ana@example.com',
      role: 'contributor',
    } satisfies CreateUserRequest);
    expect(host.querySelector('button[type=submit]')!.textContent).toContain('Adding…');

    const pending = create.mock.results[0].value as Subject<DashboardUser>;
    pending.next(NEW_USER);
    pending.complete();
    await fixture.whenStable();

    expect(done).toHaveBeenCalledWith(
      'Ana Ruiz was added. They can sign in with their Google account now.',
    );
    expect(dialog().open).toBe(false);
  });

  it('puts USER_EMAIL_TAKEN under the email field', async () => {
    const error = new AppError('Taken', 'USER_EMAIL_TAKEN');
    create.mockReturnValue(throwError(() => error));
    fillValidForm();

    await submitForm();

    expect(host.querySelector('#user-email-error')!.textContent).toContain(
      'Another user already has this email address.',
    );
    expect(host.querySelector('[role=alert]')!.textContent!.trim()).toBe('');
    expect(error.isHandled).toBe(true);
    expect(dialog().open).toBe(true);
  });

  it('shows any other error above the buttons', async () => {
    const error = new AppError('Offline', 'NETWORK_ERROR');
    create.mockReturnValue(throwError(() => error));
    fillValidForm();

    await submitForm();

    expect(host.querySelector('[role=alert]')!.textContent).toContain(
      "The user couldn't be added.",
    );
    expect(error.isHandled).toBe(true);
  });

  describe('editing', () => {
    let done = vi.fn<(message: string) => void>();

    /** Reopens the dialog to edit `user`. */
    async function edit(user: DashboardUser): Promise<void> {
      fixture.componentInstance.close();
      fixture.componentInstance.open(user);
      await fixture.whenStable();
    }

    function button(text: string): HTMLButtonElement {
      return [...host.querySelectorAll('button')].find((b) => b.textContent!.trim() === text)!;
    }

    function confirmDialog(): HTMLDialogElement {
      return host.querySelector('app-confirm-dialog dialog')!;
    }

    beforeEach(async () => {
      done = vi.fn<(message: string) => void>();
      fixture.componentInstance.done.subscribe(done);
      await edit(ANA);
    });

    it("opens with the user's values and locks what can't change", async () => {
      expect(host.querySelector('h2')!.textContent).toContain('Edit user');
      expect(input('user-name').value).toBe('Ana Ruiz');
      // Linked to Google: the email comes from Google
      expect(input('user-email').disabled).toBe(true);
      expect(input('user-email').getAttribute('aria-describedby')).toBe('user-email-hint');

      await edit(ME);
      // An owner stays an owner
      const radios = [...host.querySelectorAll<HTMLInputElement>('input[type=radio]')];
      expect(radios.every((r) => r.disabled)).toBe(true);
    });

    it('sends only what changed and says so', async () => {
      update.mockReturnValue(of({ ...ANA, displayName: 'Ana R.', role: 'contributor' }));
      type('user-name', '  Ana R. ');
      host.querySelector<HTMLInputElement>('input[value=contributor]')!.click();

      await submitForm();

      expect(update).toHaveBeenCalledWith('2', { displayName: 'Ana R.', role: 'contributor' });
      expect(done).toHaveBeenCalledWith("Ana R.'s changes were saved.");
      expect(dialog().open).toBe(false);
    });

    it('just closes when nothing changed', async () => {
      await submitForm();

      expect(update).not.toHaveBeenCalled();
      expect(done).not.toHaveBeenCalled();
      expect(dialog().open).toBe(false);
    });

    it('shows OWNER_ROLE_IS_PERMANENT above the buttons', async () => {
      const error = new AppError('Permanent', 'OWNER_ROLE_IS_PERMANENT');
      update.mockReturnValue(throwError(() => error));
      type('user-name', 'Ana R.');

      await submitForm();

      expect(host.querySelector('form [role=alert]')!.textContent).toContain(
        "The owner role can't be taken away.",
      );
      expect(error.isHandled).toBe(true);
      expect(dialog().open).toBe(true);
    });

    it('deactivates after the confirmation and closes both dialogs', async () => {
      update.mockReturnValue(of({ ...ANA, active: false }));

      button('Deactivate').click();
      await fixture.whenStable();
      expect(confirmDialog().open).toBe(true);
      expect(update).not.toHaveBeenCalled();

      [...confirmDialog().querySelectorAll('button')].at(-1)!.click();
      await fixture.whenStable();

      expect(update).toHaveBeenCalledWith('2', { active: false });
      expect(done).toHaveBeenCalledWith('Ana Ruiz was deactivated.');
      expect(confirmDialog().open).toBe(false);
      expect(dialog().open).toBe(false);
    });

    it('calls the right endpoint for each action', async () => {
      revokeSessions.mockReturnValue(of(null));
      unlinkGoogle.mockReturnValue(of(null));

      for (const [label, call] of [
        ['Sign out everywhere', revokeSessions],
        ['Unlink Google', unlinkGoogle],
      ] as const) {
        await edit(ANA);
        button(label).click();
        await fixture.whenStable();
        [...confirmDialog().querySelectorAll('button')].at(-1)!.click();
        await fixture.whenStable();
        expect(call).toHaveBeenCalledWith('2');
      }
    });

    it('keeps the confirmation open with the reason when the action fails', async () => {
      const error = new AppError('Last owner', 'LAST_ACTIVE_OWNER');
      update.mockReturnValue(throwError(() => error));

      button('Deactivate').click();
      await fixture.whenStable();
      [...confirmDialog().querySelectorAll('button')].at(-1)!.click();
      await fixture.whenStable();

      expect(confirmDialog().querySelector('[role=alert]')!.textContent).toContain(
        'At least one owner has to stay active.',
      );
      expect(confirmDialog().open).toBe(true);
      expect(error.isHandled).toBe(true);
      expect(done).not.toHaveBeenCalled();
    });

    it('disables the actions while there are unsaved changes', async () => {
      expect(button('Deactivate').disabled).toBe(false);

      type('user-name', 'Ana R.');
      await fixture.whenStable();

      expect(button('Deactivate').disabled).toBe(true);
    });

    it('offers no access actions on your own account', async () => {
      await edit(ME);

      expect(button('Deactivate')).toBeUndefined();
      expect(host.textContent).toContain("You can't change your own access.");
    });
  });
});
