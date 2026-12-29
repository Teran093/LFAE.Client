import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DashboardEventSummary } from '../../../core/models/dashboard-event';
import { DashboardEventService } from '../../../core/services/dashboard-event.service';
import { DashboardEventsPage } from './dashboard-events-page';

function event(id: string, changes: Partial<DashboardEventSummary> = {}): DashboardEventSummary {
  return {
    id,
    slug: id,
    title: id,
    published: true,
    over: false,
    startDate: '2026-12-05',
    endDate: null,
    churchId: null,
    church: null,
    city: 'Lisboa',
    country: { code: 'PT', name: 'Portugal' },
    registration: 'not_needed',
    updatedAt: '2026-12-20T10:00:00Z',
    ...changes,
  };
}

const EVENTS = [
  event('Conference', { endDate: '2026-12-07', registration: 'open' }),
  event('Youth day', { published: false, church: 'Church in Gijón', city: 'Gijón' }),
  event('Old retreat', { over: true }),
];

describe('DashboardEventsPage', () => {
  let fixture: ComponentFixture<DashboardEventsPage>;
  let page: HTMLElement;
  let reload: ReturnType<typeof vi.fn>;

  async function setUp(
    list: DashboardEventSummary[],
    state: { error?: Error; isLoading?: boolean } = {},
  ): Promise<void> {
    reload = vi.fn();
    const events = {
      hasValue: () => !state.error,
      value: signal(list),
      error: () => state.error,
      status: () => 'resolved',
      isLoading: () => state.isLoading ?? false,
      reload,
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: DashboardEventService, useValue: { events } }],
    });
    fixture = TestBed.createComponent(DashboardEventsPage);
    page = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  function rows(): string[] {
    return [...page.querySelectorAll('[data-event]')].map((row) =>
      row.textContent!.replace(/\s+/g, ' ').trim(),
    );
  }

  function button(text: string): HTMLButtonElement {
    return [...page.querySelectorAll('button')].find((b) =>
      b.textContent!.replace(/\s+/g, ' ').trim().startsWith(text),
    )!;
  }

  async function search(text: string): Promise<void> {
    const box = page.querySelector<HTMLInputElement>('#event-search')!;
    box.value = text;
    box.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('shows the events to come, with their days, place and state', async () => {
    await setUp(EVENTS);
    expect(reload).toHaveBeenCalled();
    expect(rows()).toHaveLength(2);
    expect(rows()[0]).toMatch(/5\s–\s7 December 2026/);
    expect(rows()[0]).toContain('Lisboa, Portugal');
    expect(rows()[0]).toContain('Registration open');
    expect(rows()[0]).not.toContain('Draft');
    expect(rows()[1]).toContain('Draft');
    expect(rows()[1]).toContain('Church in Gijón');
    expect(page.querySelector('[data-event] a')!.getAttribute('href')).toBe(
      '/dashboard/events/Conference',
    );
  });

  it('keeps the past ones apart', async () => {
    await setUp(EVENTS);
    button('Past').click();
    await fixture.whenStable();
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toContain('Old retreat');
  });

  it('finds an event by its title, city or church, without accents', async () => {
    await setUp(EVENTS);
    await search('gijon');
    expect(rows()).toHaveLength(1);
    await search('nothing');
    expect(page.textContent).toContain('No events match');
    button('Clear the search').click();
    await fixture.whenStable();
    expect(rows()).toHaveLength(2);
  });

  it('says so when there is nothing to come', async () => {
    await setUp([event('Old retreat', { over: true })]);
    expect(page.textContent).toContain('No upcoming events');
  });

  it('says so when there are none, while loading and after an error', async () => {
    await setUp([]);
    expect(page.textContent).toContain('No events yet');

    TestBed.resetTestingModule();
    await setUp([], { isLoading: true });
    expect(page.textContent).toContain('Loading events');

    TestBed.resetTestingModule();
    await setUp([], { error: new Error() });
    button('Try again').click();
    expect(reload).toHaveBeenCalledTimes(2);
  });
});
