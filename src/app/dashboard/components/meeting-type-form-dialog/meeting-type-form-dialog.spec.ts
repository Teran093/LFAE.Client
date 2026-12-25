import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { Language } from '../../../core/models/language';
import { MeetingTypeDetail } from '../../../core/models/meeting-type';
import { MeetingTypeService } from '../../../core/services/meeting-type.service';
import { NotificationService } from '../../../core/services/notification.service';
import { MeetingTypeFormDialog } from './meeting-type-form-dialog';

const LANGUAGES: Language[] = [
  { code: 'es', name: 'Spanish', active: true, isDefault: false },
  { code: 'en', name: 'English', active: true, isDefault: true },
  { code: 'fr', name: 'French', active: false, isDefault: false },
];
const PRAYER: MeetingTypeDetail = {
  id: '7',
  translations: [{ languageCode: 'en', name: 'Prayer' }],
  usedBy: [],
};

describe('MeetingTypeFormDialog', () => {
  let fixture: ComponentFixture<MeetingTypeFormDialog>;
  let host: HTMLElement;
  let create: ReturnType<typeof vi.fn>;
  let success: ReturnType<typeof vi.fn>;
  let created: MeetingTypeDetail[];

  beforeAll(() => {
    // jsdom has no showModal() or close(): just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  beforeEach(async () => {
    create = vi.fn();
    success = vi.fn();
    created = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: MeetingTypeService, useValue: { create } },
        { provide: NotificationService, useValue: { success } },
      ],
    });
    fixture = TestBed.createComponent(MeetingTypeFormDialog);
    fixture.componentRef.setInput('languages', LANGUAGES);
    fixture.componentInstance.created.subscribe((type) => created.push(type));
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await open();
  });

  async function open(): Promise<void> {
    fixture.componentInstance.open();
    await fixture.whenStable();
  }

  function input(language: string): HTMLInputElement {
    return host.querySelector<HTMLInputElement>(`#meeting-type-name-${language}`)!;
  }

  async function type(language: string, name: string): Promise<void> {
    input(language).value = name;
    input(language).dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function submitForm(): Promise<void> {
    host.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('asks for the name in each active language, the default first', () => {
    const names = [...host.querySelectorAll('input')].map((i) => i.id.slice(-2));
    expect(names).toEqual(['en', 'es']);
    expect(document.activeElement).toBe(input('en'));
  });

  it('adds the type, says so, hands it over and closes', async () => {
    create.mockReturnValue(of(PRAYER));
    await type('en', ' Prayer ');
    await type('es', '  ');
    await submitForm();
    expect(create).toHaveBeenCalledWith({ translations: PRAYER.translations });
    expect(success).toHaveBeenCalledWith('Prayer was added.');
    expect(created).toEqual([PRAYER]);
    expect(host.querySelector('dialog')!.open).toBe(false);

    await open();
    expect(input('en').value).toBe('');
  });

  it('needs the name in the default language', async () => {
    await type('es', 'Oración');
    await submitForm();
    expect(host.querySelector('#meeting-type-name-en-error')!.textContent).toContain(
      'Enter the name in English.',
    );
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    ['MEETING_TYPE_NAME_TAKEN', 'already has one of these names'],
    ['NETWORK_ERROR', "couldn't be added"],
  ])('says %s above the buttons and stays open', async (code, message) => {
    const failure = new AppError('Refused', code);
    create.mockReturnValue(throwError(() => failure));
    await type('en', 'Prayer');
    await submitForm();
    expect(host.querySelector('[data-form-error]')!.textContent).toContain(message);
    expect(failure.isHandled).toBe(true);
    expect(host.querySelector('dialog')!.open).toBe(true);
    expect(created).toEqual([]);
  });
});
