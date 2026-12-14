import { TestBed } from '@angular/core/testing';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    service = TestBed.inject(NotificationService);
  });

  it('adds successes and errors, oldest first', () => {
    service.success('Saved.');
    service.showError('Offline.');

    expect(service.toasts().map((t) => [t.kind, t.text])).toEqual([
      ['success', 'Saved.'],
      ['error', 'Offline.'],
    ]);
  });

  it('translates error codes, and unknown ones read as unexpected', () => {
    service.showErrorByCode('LAST_ACTIVE_OWNER');
    service.showErrorByCode('SOMETHING_NEW', 'Fallback.');

    expect(service.toasts().map((t) => t.text)).toEqual([
      'There must always be at least one active owner.',
      'An unexpected error occurred.',
    ]);
  });

  it('keeps only the three newest', () => {
    ['1', '2', '3', '4'].forEach((text) => service.success(text));

    expect(service.toasts().map((t) => t.text)).toEqual(['2', '3', '4']);
  });

  it('removes a dismissed one', () => {
    service.success('Saved.');
    service.success('Added.');

    service.dismiss(service.toasts()[0].id);

    expect(service.toasts().map((t) => t.text)).toEqual(['Added.']);
  });
});
