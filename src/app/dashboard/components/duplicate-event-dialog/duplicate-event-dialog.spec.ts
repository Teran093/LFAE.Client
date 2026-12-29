import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { DashboardEvent } from '../../../core/models/dashboard-event';
import { DashboardEventService } from '../../../core/services/dashboard-event.service';
import { DuplicateEventDialog } from './duplicate-event-dialog';

const COPY = { id: 'copy' } as DashboardEvent;
const CONFERENCE = {
  id: '1',
  title: 'Conference',
  startDate: '2026-07-06',
  endDate: '2026-07-10',
};

describe('DuplicateEventDialog', () => {
  let fixture: ComponentFixture<DuplicateEventDialog>;
  let host: HTMLElement;
  let duplicate: ReturnType<typeof vi.fn>;
  let reload: ReturnType<typeof vi.fn>;
  let copies: DashboardEvent[];

  beforeEach(async () => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
    Element.prototype.scrollIntoView ??= () => undefined;
    duplicate = vi.fn().mockReturnValue(of(COPY));
    reload = vi.fn();
    copies = [];
    TestBed.configureTestingModule({
      providers: [{ provide: DashboardEventService, useValue: { duplicate, events: { reload } } }],
    });
    fixture = TestBed.createComponent(DuplicateEventDialog);
    fixture.componentInstance.duplicated.subscribe((copy) => copies.push(copy));
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    fixture.componentInstance.open(CONFERENCE);
    await fixture.whenStable();
  });

  afterEach(() => host.remove());

  function box(id: string): HTMLInputElement {
    return host.querySelector<HTMLInputElement>(`#duplicate-${id}`)!;
  }

  async function fill(id: string, value: string): Promise<void> {
    box(id).value = value;
    box(id).dispatchEvent(new Event('input', { bubbles: true }));
    box(id).dispatchEvent(new Event('change', { bubbles: true }));
    box(id).dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    host.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('names the event and asks for its new days', async () => {
    expect(host.querySelector('h2')!.textContent).toContain('Duplicate Conference');
    expect(box('start-date').value).toBe('');
    await submit();
    expect(host.querySelector('#duplicate-start-date-error')!.textContent).toContain(
      'Enter the day.',
    );
    expect(duplicate).not.toHaveBeenCalled();
  });

  it('suggests a last day as long as the original, and sends both', async () => {
    await fill('start-date', '05/07/2027');
    expect(box('end-date').value).toBe('09/07/2027');
    await submit();
    expect(duplicate).toHaveBeenCalledExactlyOnceWith('1', {
      startDate: '2027-07-05',
      endDate: '2027-07-09',
    });
    expect(copies).toEqual([COPY]);
    expect(host.querySelector('dialog')!.open).toBe(false);
  });

  it('leaves a last day typed by the person as it is', async () => {
    await fill('end-date', '20/07/2027');
    await fill('start-date', '05/07/2027');
    expect(box('end-date').value).toBe('20/07/2027');
  });

  it('suggests nothing for a one-day event, and refuses days in the wrong order', async () => {
    fixture.componentInstance.open({ ...CONFERENCE, endDate: null });
    await fixture.whenStable();
    await fill('start-date', '05/07/2027');
    expect(box('end-date').value).toBe('');
    await fill('end-date', '04/07/2027');
    await submit();
    expect(host.textContent).toContain('The last day comes before the first one.');
    expect(duplicate).not.toHaveBeenCalled();

    await fill('end-date', '');
    await submit();
    expect(duplicate).toHaveBeenCalledExactlyOnceWith('1', {
      startDate: '2027-07-05',
      endDate: null,
    });
  });

  it.each([
    ['EVENT_CHURCH_IN_TRASH', 'Its church is in the trash'],
    ['RESOURCE_NOT_FOUND', 'to the trash'],
    ['NETWORK_ERROR', 'Check your connection'],
  ])('stays open and says why it failed: %s', async (code, message) => {
    duplicate.mockReturnValue(throwError(() => new AppError('No', code)));
    await fill('start-date', '05/07/2027');
    await submit();
    expect(host.querySelector('dialog')!.open).toBe(true);
    expect(host.querySelector('[role=alert]')!.textContent).toContain(message);
    expect(reload).toHaveBeenCalledTimes(code === 'RESOURCE_NOT_FOUND' ? 1 : 0);
  });
});
