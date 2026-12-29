import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { appConfig } from '../../app.config';
import { AuthService } from '../../core/services/auth.service';
import { API_BASE_URL } from '../../core/tokens/api-base-url';
import { DashboardActivityPage } from './dashboard-activity-page/dashboard-activity-page';
import { DashboardChurchPage } from './dashboard-church-page/dashboard-church-page';
import { DashboardChurchesPage } from './dashboard-churches-page/dashboard-churches-page';
import { DashboardChurchesTrashPage } from './dashboard-churches-trash-page/dashboard-churches-trash-page';
import { DashboardEventPage } from './dashboard-event-page/dashboard-event-page';
import { DashboardEventsPage } from './dashboard-events-page/dashboard-events-page';
import { DashboardEventsTrashPage } from './dashboard-events-trash-page/dashboard-events-trash-page';
import { DashboardLanguagesPage } from './dashboard-languages-page/dashboard-languages-page';
import { DashboardMeetingTypesPage } from './dashboard-meeting-types-page/dashboard-meeting-types-page';
import { DashboardUsersPage } from './dashboard-users-page/dashboard-users-page';

/** Which pages load their lists again when the person comes back to the tab. */
describe('Coming back to a dashboard page', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Answers every request, and gives the paths asked for. */
  async function answerAll(): Promise<string[]> {
    const paths: string[] = [];
    TestBed.tick();
    for (const { request, flush } of TestBed.inject(HttpTestingController)
      .match(() => true)
      .map((r) => ({ request: r.request, flush: (body: object) => r.flush(body) }))) {
      paths.push(request.url.replace('/api/', ''));
      flush(request.url.includes('activity') ? { content: [], page: 0, totalPages: 0 } : []);
    }
    await TestBed.inject(ApplicationRef).whenStable();
    return paths.sort();
  }

  it.each<[string, Type<unknown>, string[]]>([
    ['Events', DashboardEventsPage, ['dashboard/events']],
    ['Churches', DashboardChurchesPage, ['dashboard/churches']],
    ['Trash', DashboardChurchesTrashPage, ['dashboard/churches/trash']],
    ['Events trash', DashboardEventsTrashPage, ['dashboard/events/trash']],
    ['Meeting types', DashboardMeetingTypesPage, ['dashboard/meeting-types', 'languages']],
    ['Languages', DashboardLanguagesPage, ['dashboard/countries', 'languages']],
    ['Users', DashboardUsersPage, ['dashboard/users']],
    ['Activity', DashboardActivityPage, ['dashboard/activity', 'dashboard/users']],
    // Never: it would change what the person is editing
    ['One church', DashboardChurchPage, []],
    ['One event', DashboardEventPage, []],
  ])('%s', async (_, page, expected) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '' },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map() } } },
        { provide: AuthService, useValue: { user: signal({ id: '1', role: 'owner' }) } },
      ],
    });
    TestBed.createComponent(page).detectChanges();
    await answerAll();
    await answerAll();

    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    vi.setSystemTime(Date.now() + 5 * 60_000);
    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));

    expect(await answerAll()).toEqual(expected);
  });
});
