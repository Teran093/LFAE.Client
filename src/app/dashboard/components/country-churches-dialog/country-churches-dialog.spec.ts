import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { appConfig } from '../../../app.config';
import { CountryDetail, CountrySummary } from '../../../core/models/country';
import { API_BASE_URL } from '../../../core/tokens/api-base-url';
import { CountryChurchesDialog } from './country-churches-dialog';

const URL = '/api/dashboard/countries';
const SPAIN: CountrySummary = {
  code: 'ES',
  name: 'Spain',
  translations: [{ languageCode: 'en', name: 'Spain' }],
  churchCount: 2,
};
const SPAIN_DETAIL: CountryDetail = {
  code: 'ES',
  translations: SPAIN.translations,
  usedBy: [
    { id: '1', name: 'LFA Madrid', city: 'Madrid' },
    { id: '2', name: 'LFA Vigo', city: 'Vigo' },
  ],
};

describe('CountryChurchesDialog', () => {
  let fixture: ComponentFixture<CountryChurchesDialog>;
  let host: HTMLElement;
  let backend: HttpTestingController;

  beforeAll(() => {
    // jsdom has no showModal() or close(): just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '' },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CountryChurchesDialog);
    host = fixture.nativeElement as HTMLElement;
    TestBed.tick();
    // CountryService loads its list as soon as it's injected; this dialog doesn't use it
    backend.match(URL).forEach((request) => request.flush([]));
  });

  afterEach(() => backend.verify());

  function open(country: CountrySummary): void {
    fixture.componentInstance.open(country);
    TestBed.tick();
  }

  it('asks for the churches only when it opens, and lists them with their city', async () => {
    backend.expectNone(`${URL}/ES`);

    open(SPAIN);
    expect(host.querySelector('dialog')!.open).toBe(true);
    backend.expectOne(`${URL}/ES`).flush(SPAIN_DETAIL);
    await fixture.whenStable();

    expect(host.querySelector('h2')!.textContent).toContain('Churches in Spain');
    const rows = [...host.querySelectorAll('li')].map((li) => li.textContent!);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('LFA Madrid');
    expect(rows[1]).toContain('Vigo');
  });

  it('asks again when the same country is opened again, as its churches may have changed', async () => {
    open(SPAIN);
    backend.expectOne(`${URL}/ES`).flush(SPAIN_DETAIL);
    await fixture.whenStable();
    fixture.componentInstance.close();

    open(SPAIN);
    backend.expectOne(`${URL}/ES`).flush({ ...SPAIN_DETAIL, usedBy: [SPAIN_DETAIL.usedBy[0]] });
    await fixture.whenStable();

    expect(host.querySelectorAll('li')).toHaveLength(1);
  });

  it('offers to try again when the churches cannot be loaded', async () => {
    open(SPAIN);
    backend.expectOne(`${URL}/ES`).flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(host.textContent).toContain("couldn't be loaded");

    [...host.querySelectorAll('button')]
      .find((button) => button.textContent!.includes('Try again'))!
      .click();
    TestBed.tick();
    backend.expectOne(`${URL}/ES`).flush(SPAIN_DETAIL);
    await fixture.whenStable();
    expect(host.querySelectorAll('li')).toHaveLength(2);
  });
});
