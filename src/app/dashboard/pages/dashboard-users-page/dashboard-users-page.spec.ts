import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardUsersPage } from './dashboard-users-page';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardUser } from '../../../core/models/dashboard-user';
import { UserRole } from '../../../core/models/current-user';

function user(id: string, displayName: string, role: UserRole, active = true): DashboardUser {
  return {
    id,
    email: `${displayName.split(' ')[0].toLowerCase()}@example.com`,
    displayName,
    role,
    active,
    linkedToGoogle: true,
    lastLoginAt: '2026-12-01T10:00:00Z',
    createdAt: '2026-11-01T10:00:00Z',
  };
}

const USERS = [
  user('1', 'Isaac Terán', 'owner'),
  user('2', 'João Silva', 'owner'),
  user('3', 'Ana Ruiz', 'editor'),
  user('4', 'Luis Pereira', 'contributor'),
  user('5', 'Marta Gómez', 'editor', false),
];

describe('DashboardUsersPage', () => {
  let fixture: ComponentFixture<DashboardUsersPage>;
  let page: HTMLElement;

  beforeEach(async () => {
    // Just the parts of httpResource the page reads, already loaded
    const users = {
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

  async function type(text: string): Promise<void> {
    const box = page.querySelector<HTMLInputElement>('#user-search')!;
    box.value = text;
    box.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('lists everyone and counts each chip once', () => {
    expect(names()).toHaveLength(5);
    // Marta is a deactivated editor: under Deactivated, not under Editors
    expect(chips()).toEqual([
      'Everyone 5',
      'Owners 2',
      'Editors 1',
      'Contributors 1',
      'Deactivated 1',
    ]);
  });

  it('shows only active users of a role, and deactivated ones under their own chip', async () => {
    chip('Editors').click();
    await fixture.whenStable();
    expect(names()).toEqual(['Ana Ruiz']);
    expect(chip('Editors').getAttribute('aria-pressed')).toBe('true');

    chip('Deactivated').click();
    await fixture.whenStable();
    expect(names()).toEqual(['Marta Gómez']);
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
    expect(chips()).toEqual([
      'Everyone 4',
      'Owners 2',
      'Editors 1',
      'Contributors 1',
      'Deactivated 0',
    ]);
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
