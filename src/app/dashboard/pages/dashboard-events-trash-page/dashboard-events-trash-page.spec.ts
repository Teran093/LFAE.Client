import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { appConfig } from '../../../app.config';
import { TrashedEvent } from '../../../core/models/dashboard-event';
import { NotificationService } from '../../../core/services/notification.service';
import { API_BASE_URL } from '../../../core/tokens/api-base-url';
import { DashboardEventsTrashPage } from './dashboard-events-trash-page';

const URL = '/api/dashboard/events/trash';
const RETREAT: TrashedEvent = {
  id: '1',
  slug: 'retreat',
  title: 'Retreat',
  startDate: '2027-02-05',
  endDate: '2027-02-07',
  deletedAt: '2026-12-20T10:00:00Z',
  deletedByName: 'Ana',
  purgeAt: '2099-03-20T10:00:00Z',
};

/** What it has in common with the churches' trash is in dashboard-churches-trash-page.spec.ts. */
describe('DashboardEventsTrashPage', () => {
  let page: HTMLElement;
  let backend: HttpTestingController;
  const success = vi.fn();

  beforeEach(async () => {
    success.mockClear();
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '' },
        { provide: NotificationService, useValue: { success } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(DashboardEventsTrashPage);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    backend.expectOne(URL).flush([RETREAT]);
    await TestBed.inject(ApplicationRef).whenStable();
    fixture.detectChanges();
  });

  /** Restores the event and lets the answer reach the page. */
  async function restore(body: object | null, status: number): Promise<void> {
    [...page.querySelectorAll('button')].find((b) => b.textContent!.includes('Restore'))!.click();
    TestBed.tick();
    backend.expectOne(`${URL}/1/restore`).flush(body, { status, statusText: 'Answer' });
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  it('lists the events with their days', () => {
    const row = page.querySelector('[data-trashed]')!.textContent!;
    expect(row).toContain('Retreat');
    expect(row).toMatch(/5\s–\s7 February 2027/);
    expect(page.querySelector('a')!.getAttribute('href')).toBe('/dashboard/events');
  });

  it('restores an event without saying that it is on the website: it may be a draft', async () => {
    await restore(null, 204);
    expect(success).toHaveBeenCalledWith('Retreat was restored.');
  });

  it('asks for its church first when that is in the trash', async () => {
    await restore({ code: 'EVENT_CHURCH_IN_TRASH' }, 409);
    expect(page.querySelector('[data-error]')!.textContent).toContain('Restore the church first');
    expect(page.querySelector('[data-trashed]')).not.toBeNull();
  });
});
