import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Toaster } from './toaster';
import { NotificationService } from '../../../core/services/notification.service';

describe('Toaster', () => {
  let fixture: ComponentFixture<Toaster>;
  let host: HTMLElement;
  let notifications: NotificationService;

  beforeEach(() => {
    // Only the toast's own timer: Angular's scheduler keeps the real ones
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fixture = TestBed.createComponent(Toaster);
    host = fixture.nativeElement as HTMLElement;
    notifications = TestBed.inject(NotificationService);
    TestBed.tick();
  });

  afterEach(() => vi.useRealTimers());

  /** Renders (which starts new toasts' timers), then runs the timers due in `ms`. */
  function wait(ms = 0): void {
    TestBed.tick();
    vi.advanceTimersByTime(ms);
    TestBed.tick();
  }

  function toasts(): HTMLElement[] {
    return [...host.querySelectorAll<HTMLElement>('app-toast')];
  }

  it('puts errors in the alert region and successes in the status region', () => {
    notifications.success('Saved.');
    notifications.showError('Offline.');
    wait();

    expect(host.querySelector('[role=alert]')!.textContent).toContain('Offline.');
    expect(host.querySelector('[role=status]')!.textContent).toContain('Saved.');
  });

  it('closes a success by itself, but not an error', () => {
    notifications.success('Saved.');
    notifications.showError('Offline.');
    wait(6000);

    expect(notifications.toasts().map((t) => t.text)).toEqual(['Offline.']);
  });

  it('shows a note in the status region, and closes it by itself', () => {
    notifications.info('Nothing to save.');
    wait();
    expect(host.querySelector('[role=status]')!.textContent).toContain('Nothing to save.');
    wait(6000);
    expect(notifications.toasts()).toHaveLength(0);
  });

  it('waits while the pointer is on a success', () => {
    notifications.success('Saved.');
    wait();
    toasts()[0].dispatchEvent(new MouseEvent('mouseenter'));
    wait(10000);
    expect(notifications.toasts()).toHaveLength(1);

    toasts()[0].dispatchEvent(new MouseEvent('mouseleave'));
    wait(6000);
    expect(notifications.toasts()).toHaveLength(0);
  });

  it('closes with its close button', () => {
    notifications.showError('Offline.');
    wait();

    toasts()[0].querySelector('button')!.click();
    wait();

    expect(notifications.toasts()).toHaveLength(0);
  });
});
