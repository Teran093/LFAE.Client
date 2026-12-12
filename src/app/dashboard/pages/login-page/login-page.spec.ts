import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Location } from '@angular/common';
import { RouterTestingHarness } from '@angular/router/testing';
import { LoginPage } from './login-page';
import { API_BASE_URL } from '../../../core/tokens/api-base-url';
import { NotificationService } from '../../../core/services/notification.service';

describe('LoginPage', () => {
  async function open(url: string, apiBaseUrl: string | null = ''): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'dashboard/login', component: LoginPage }]),
        { provide: API_BASE_URL, useValue: apiBaseUrl },
      ],
    });
    const harness = await RouterTestingHarness.create(url);
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  }

  it('starts the Google sign-in with a full page load to the API', async () => {
    const page = await open('/dashboard/login');

    const link = page.querySelector<HTMLAnchorElement>(
      'a[href="/api/oauth2/authorization/google"]',
    );
    expect(link?.textContent).toContain('Sign in with Google');
  });

  it("explains a refused sign-in without saying why (the API doesn't tell strangers)", async () => {
    const page = await open('/dashboard/login?error=no_access');

    expect(page.textContent).toContain("doesn't have access to the dashboard");
  });

  it('confirms signing out with a toast, once, and moves focus to the heading', async () => {
    await open('/dashboard/login?status=signed_out');
    await TestBed.inject(ApplicationRef).whenStable();

    const toasts = TestBed.inject(NotificationService).toasts();
    expect(toasts.map((t) => t.text)).toEqual(["You've signed out."]);
    expect(document.activeElement?.id).toBe('login-heading');
    // The flag is gone, so a reload doesn't show the toast again
    expect(TestBed.inject(Location).path()).toBe('/dashboard/login');
  });

  it('shows a generic message for an unknown error', async () => {
    const page = await open('/dashboard/login?error=something_new');

    expect(page.textContent).toContain("Signing in didn't work.");
  });

  it('says that signing in is unavailable when no backend is deployed', async () => {
    const page = await open('/dashboard/login', null);

    expect(page.querySelector('a[href*="oauth2"]')).toBeNull();
    expect(page.textContent).toContain("Signing in isn't available yet");
  });
});
