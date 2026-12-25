import { signal } from '@angular/core';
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
  let update: ReturnType<typeof vi.fn>;
  let reloadList: ReturnType<typeof vi.fn>;
  let requestedId: () => string | undefined;
  const detail = signal<MeetingTypeDetail | undefined>(undefined);
  const detailError = signal<unknown>(undefined);
  const reloadDetail = vi.fn();
  let success: ReturnType<typeof vi.fn>;
  let created: MeetingTypeDetail[];

  beforeAll(() => {
    // jsdom has no showModal() or close(): just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  });

  beforeEach(async () => {
    create = vi.fn();
    update = vi.fn();
    reloadList = vi.fn();
    detail.set(undefined);
    detailError.set(undefined);
    const detailResource = (id: () => string | undefined) => {
      requestedId = id;
      return {
        hasValue: () => detail() !== undefined,
        value: detail,
        error: detailError,
        reload: reloadDetail,
      };
    };
    success = vi.fn();
    created = [];
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MeetingTypeService,
          useValue: { create, update, detailResource, meetingTypes: { reload: reloadList } },
        },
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

  describe('editing', () => {
    const SAVED: MeetingTypeDetail = {
      id: '7',
      translations: [
        { languageCode: 'en', name: 'Prayer' },
        { languageCode: 'fr', name: 'Prière' },
      ],
      usedBy: [],
    };

    async function edit(): Promise<void> {
      host.querySelector('dialog')!.close();
      fixture.componentInstance.open({ id: '7', name: 'Prayer', churchCount: 1 });
      await fixture.whenStable();
    }

    async function editLoaded(): Promise<void> {
      await edit();
      detail.set(SAVED);
      await fixture.whenStable();
    }

    it('loads the names, then offers every active language and those with a name', async () => {
      expect(requestedId()).toBeUndefined();
      await edit();
      expect(requestedId()).toBe('7');
      expect(host.querySelector('h2')!.textContent).toContain('Edit Prayer');
      expect(host.querySelector('form')).toBeNull();
      expect(host.textContent).toContain('Loading the names…');

      detail.set(SAVED);
      await fixture.whenStable();
      const values = [...host.querySelectorAll('input')].map((i) => [i.id.slice(-2), i.value]);
      expect(values).toEqual([
        ['en', 'Prayer'],
        ['es', ''],
        ['fr', 'Prière'],
      ]);
      expect(document.activeElement).toBe(input('en'));
    });

    it('saves every name, without telling the page that a type was added', async () => {
      await editLoaded();
      update.mockReturnValue(of(SAVED));
      await type('en', 'Prayer meeting');
      await submitForm();
      expect(update).toHaveBeenCalledWith('7', {
        translations: [
          { languageCode: 'en', name: 'Prayer meeting' },
          { languageCode: 'fr', name: 'Prière' },
        ],
      });
      expect(success).toHaveBeenCalledWith("Prayer meeting's names were saved.");
      expect(created).toEqual([]);
      expect(host.querySelector('dialog')!.open).toBe(false);
    });

    it('just closes when nothing changed', async () => {
      await editLoaded();
      await submitForm();
      expect(update).not.toHaveBeenCalled();
      expect(success).not.toHaveBeenCalled();
      expect(host.querySelector('dialog')!.open).toBe(false);
    });

    it.each([
      ['RESOURCE_NOT_FOUND', 'Someone has deleted'],
      ['NETWORK_ERROR', "names couldn't be saved"],
    ])('explains %s and stays open', async (code, message) => {
      await editLoaded();
      update.mockReturnValue(throwError(() => new AppError('Refused', code)));
      await type('en', 'Other');
      await submitForm();
      expect(host.querySelector('[data-form-error]')!.textContent).toContain(message);
      expect(host.querySelector('dialog')!.open).toBe(true);
      expect(reloadList).toHaveBeenCalledTimes(code === 'RESOURCE_NOT_FOUND' ? 1 : 0);
    });

    it('offers to try again when the names could not be loaded', async () => {
      await edit();
      detailError.set(new AppError('Offline', 'NETWORK_ERROR'));
      await fixture.whenStable();
      [...host.querySelectorAll('button')]
        .find((b) => b.textContent!.includes('Try again'))!
        .click();
      expect(reloadDetail).toHaveBeenCalledOnce();
    });

    it('starts empty again to add another one', async () => {
      await editLoaded();
      host.querySelector('dialog')!.close();
      await fixture.whenStable();
      await open();
      expect(host.querySelector('h2')!.textContent).toContain('New meeting type');
      expect(input('en').value).toBe('');
      expect(requestedId()).toBeUndefined();
    });
  });
});
