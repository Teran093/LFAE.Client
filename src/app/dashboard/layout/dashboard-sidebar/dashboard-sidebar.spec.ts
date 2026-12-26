import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { UnsavedChangesService } from '../../../core/services/unsaved-changes.service';
import { DashboardSidebar } from './dashboard-sidebar';

describe('DashboardSidebar', () => {
  it.each([
    ['signs out and goes to the login page', true],
    ['stays signed in when the person keeps editing', false],
  ])('%s', async (_, leaves) => {
    const logout = vi.fn(() => of(undefined));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { user: signal({ id: '1', displayName: 'Ana', role: 'editor' }), logout },
        },
        { provide: UnsavedChangesService, useValue: { canLeave: () => Promise.resolve(leaves) } },
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(DashboardSidebar);
    await fixture.whenStable();

    const buttons = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];
    buttons.find((b) => b.textContent!.includes('Sign out'))!.click();
    await fixture.whenStable();
    expect(logout).toHaveBeenCalledTimes(leaves ? 1 : 0);
    expect(navigate).toHaveBeenCalledTimes(leaves ? 1 : 0);
  });
});
