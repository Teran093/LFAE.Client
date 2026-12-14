import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { UserFormDialog } from './user-form-dialog';
import { UserService } from '../../../core/services/user.service';
import { NotificationService } from '../../../core/services/notification.service';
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

/** An owner, whose role can't change. */
const OWNER: DashboardUser = {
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
    create = vi.fn();
    update = vi.fn();
    success = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: UserService, useValue: { create, update } },
        { provide: NotificationService, useValue: { success } },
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

    expect(success).toHaveBeenCalledWith(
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
    /** Reopens the dialog to edit `user`. */
    async function edit(user: DashboardUser): Promise<void> {
      fixture.componentInstance.close();
      fixture.componentInstance.open(user);
      await fixture.whenStable();
    }

    beforeEach(() => edit(ANA));

    it("opens with the user's values and locks what can't change", async () => {
      expect(host.querySelector('h2')!.textContent).toContain('Edit user');
      expect(input('user-name').value).toBe('Ana Ruiz');
      // Linked to Google: the email comes from Google
      expect(input('user-email').disabled).toBe(true);
      expect(input('user-email').getAttribute('aria-describedby')).toBe('user-email-hint');

      await edit(OWNER);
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
      expect(success).toHaveBeenCalledWith("Ana R.'s changes were saved.");
      expect(dialog().open).toBe(false);
    });

    it('just closes when nothing changed', async () => {
      await submitForm();

      expect(update).not.toHaveBeenCalled();
      expect(success).not.toHaveBeenCalled();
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
  });
});
