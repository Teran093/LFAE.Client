import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardUsersPage } from './dashboard-users-page';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardUser } from '../../../core/models/dashboard-user';
import { UserRole } from '../../../core/models/current-user';

function user(
  id: string,
  displayName: string,
  role: UserRole,
  active = true,
  linkedToGoogle = true,
): DashboardUser {
  return {
    id,
    email: `${displayName.split(' ')[0].toLowerCase()}@example.com`,
    displayName,
    role,
    active,
    linkedToGoogle,
    lastLoginAt: '2026-12-01T10:00:00Z',
    createdAt: '2026-11-01T10:00:00Z',
  };
}

const USERS = [
  user('1', 'Isaac Terán', 'owner'),
  user('2', 'João Silva', 'owner'),
  user('3', 'Ana Ruiz', 'editor'),
  user('4', 'Luis Pereira', 'contributor', true, false),
  user('5', 'Marta Gómez', 'editor', false),
];

describe('DashboardUsersPage', () => {
  let fixture: ComponentFixture<DashboardUsersPage>;
  let page: HTMLElement;

  beforeEach(async () => {
    // Just the parts of httpResource the page reads, already loaded
    const users = {
      status: () => 'resolved',
      hasValue: () => true,
      value: signal(USERS),
      isLoading: () => false,
      error: () => undefined,
      reload: () => true,
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: UserService, useValue: { users } },
        { provide: AuthService, useValue: { user: signal({ ...USERS[0], role: 'owner' }) } },
      ],
    });
    fixture = TestBed.createComponent(DashboardUsersPage);
    page = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  /** The names in the list, in order. */
  function names(): string[] {
    return [...page.querySelectorAll('li p:first-child')].map((p) =>
      p.textContent!.replace('(you)', '').trim(),
    );
  }

  /** Each chip as "Label count", e.g. "Owners 2". */
  function chips(): string[] {
    return [...page.querySelectorAll('.dash-chip')].map((b) =>
      b.textContent!.replace(/\s+/g, ' ').trim(),
    );
  }

  function chip(label: string): HTMLButtonElement {
    return [...page.querySelectorAll<HTMLButtonElement>('.dash-chip')].find((b) =>
      b.textContent!.includes(label),
    )!;
  }

  async function pickRole(value: string): Promise<void> {
    const select = page.querySelector<HTMLSelectElement>('#user-role')!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function type(text: string): Promise<void> {
    const box = page.querySelector<HTMLInputElement>('#user-search')!;
    box.value = text;
    box.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('lists everyone and counts each chip', () => {
    expect(names()).toHaveLength(5);
    expect(chips()).toEqual(['Everyone 5', 'Active 4', 'Deactivated 1', 'Not linked 1']);
  });

  it('shows the users of the pressed chip', async () => {
    chip('Deactivated').click();
    await fixture.whenStable();
    expect(names()).toEqual(['Marta Gómez']);
    expect(chip('Deactivated').getAttribute('aria-pressed')).toBe('true');

    chip('Not linked').click();
    await fixture.whenStable();
    expect(names()).toEqual(['Luis Pereira']);
  });

  it('combines the role with the chips, and counts within that role', async () => {
    await pickRole('editor');
    expect(names()).toEqual(['Ana Ruiz', 'Marta Gómez']);
    expect(chips()).toEqual(['Everyone 2', 'Active 1', 'Deactivated 1', 'Not linked 0']);

    chip('Active').click();
    await fixture.whenStable();
    expect(names()).toEqual(['Ana Ruiz']);
  });

  it('searches names and emails, ignoring case, accents and spaces around', async () => {
    await type('  JOAO ');
    expect(names()).toEqual(['João Silva']);

    await type('luis@');
    expect(names()).toEqual(['Luis Pereira']);
  });

  it('counts only the users that match the search', async () => {
    await type('i');
    // Every name but "Marta Gómez" has an "i" (and "example.com" has none)
    expect(chips()).toEqual(['Everyone 4', 'Active 4', 'Deactivated 0', 'Not linked 1']);
  });

  it('says so when nothing matches', async () => {
    await type('nobody');
    expect(names()).toEqual([]);
    expect(page.textContent).toContain('No users match');
  });

  it('marks the signed-in owner as "(you)"', () => {
    expect(page.querySelector('li')!.textContent).toContain('(you)');
  });
});
