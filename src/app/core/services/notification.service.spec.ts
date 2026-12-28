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

  it('adds notes, which are neither', () => {
    const id = service.info('Nothing to save.');
    expect(service.toasts()).toEqual([{ id, kind: 'info', text: 'Nothing to save.' }]);
  });

  it('takes one message away by the id it gave', () => {
    const id = service.showError('Offline.');
    service.showError('Another.');
    service.dismiss(id);
    expect(service.toasts().map((t) => t.text)).toEqual(['Another.']);
  });

  it('translates error codes, and unknown ones read as unexpected', () => {
    service.showErrorByCode('LAST_ACTIVE_OWNER');
    service.showErrorByCode('SOMETHING_NEW', 'Fallback.');

    expect(service.toasts().map((t) => t.text)).toEqual([
      'There must always be at least one active owner.',
      'An unexpected error occurred.',
    ]);
  });

  it.each([
    'UNKNOWN_COUNTRY_CODE',
    'COUNTRY_EXISTS',
    'COUNTRY_NAME_REQUIRED',
    'COUNTRY_NAME_TAKEN',
    'COUNTRY_IN_USE',
    'DUPLICATE_LANGUAGE',
    'CHURCH_NAME_REQUIRED',
    'CHURCH_CHANGED',
    'CHURCH_SLUG_TAKEN',
    'CHURCH_SLUG_IN_TRASH',
    'CONTACT_CONSENT_REQUIRED',
    'CONSENT_DATE_IN_FUTURE',
    'DUPLICATE_MEETING',
    'UNKNOWN_MEETING_TYPE',
    'MEETING_TYPE_NAME_REQUIRED',
    'MEETING_TYPE_NAME_TAKEN',
    'MEETING_TYPE_IN_USE',
    'SAME_MEETING_TYPE',
    'GALLERY_CHANGED',
    'GALLERY_FULL',
    'IMAGE_ALT_REQUIRED',
    'COVER_CAPTION_NOT_ALLOWED',
    'GALLERY_FRAMING_NOT_ALLOWED',
    'IMAGE_TOO_LARGE',
    'IMAGE_TOO_WIDE',
    'IMAGE_NOT_WEBP',
    'IMAGE_ANIMATED',
    'IMAGE_HAS_METADATA',
    'IMAGE_STORAGE_UNAVAILABLE',
  ])('has its own message for %s', (code) => {
    service.showErrorByCode(code, 'Fallback.');

    const text = service.toasts()[0].text;
    expect(['An unexpected error occurred.', 'Fallback.', 'Unknown error']).not.toContain(text);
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
