import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, throwError } from 'rxjs';
import { UserFormDialog } from './user-form-dialog';
import { UserService } from '../../../core/services/user.service';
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

describe('UserFormDialog', () => {
  let fixture: ComponentFixture<UserFormDialog>;
  let host: HTMLElement;
  let create: ReturnType<typeof vi.fn>;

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
    TestBed.configureTestingModule({
      providers: [{ provide: UserService, useValue: { create } }],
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

  it('sends the form, emits the new user and closes', async () => {
    create.mockReturnValue(new Subject<DashboardUser>());
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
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

    expect(saved).toHaveBeenCalledWith(NEW_USER);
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
});
