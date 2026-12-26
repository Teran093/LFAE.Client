import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { appConfig } from '../../../../../app.config';
import { API_BASE_URL } from '../../../../../core/tokens/api-base-url';
import { ContactForm } from './contact-form';

const CHURCHES = [
  { slug: 'gijon', name: 'Church in Gijón' },
  { slug: 'porto', name: 'Church in Porto' },
];

/** The "Nearest church" select. The rest of the form doesn't depend on the API. */
describe('ContactForm', () => {
  let fixture: ComponentFixture<ContactForm>;

  function open(church?: string): HttpTestingController {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '' },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(church ? { church } : {}) } },
        },
      ],
    });
    fixture = TestBed.createComponent(ContactForm);
    fixture.detectChanges();
    return TestBed.inject(HttpTestingController);
  }

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
    fixture.detectChanges();
  }

  function select(): HTMLSelectElement {
    return (fixture.nativeElement as HTMLElement).querySelector('#contact-church')!;
  }

  function options(): string[] {
    return [...select().options].map((option) => option.text.trim());
  }

  it('offers the churches of the API', async () => {
    open().expectOne('/api/churches').flush(CHURCHES);
    await settle();
    expect(options()).toEqual(["I don't know yet", 'Church in Gijón', 'Church in Porto']);
    expect(select().value).toBe('');
  });

  it('chooses the church in the address once the churches have loaded', async () => {
    open('porto').expectOne('/api/churches').flush(CHURCHES);
    await settle();
    expect(select().value).toBe('porto');
  });

  it('ignores an unknown church', async () => {
    open('nope').expectOne('/api/churches').flush(CHURCHES);
    await settle();
    expect(select().value).toBe('');
  });

  it('works without the churches when they fail to load', async () => {
    open('porto').expectOne('/api/churches').error(new ProgressEvent('error'));
    await settle();
    expect(options()).toEqual(["I don't know yet"]);
  });
});
