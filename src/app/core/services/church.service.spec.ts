import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PLATFORM_ID, REQUEST } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../tokens/api-base-url';
import { ChurchService } from './church.service';

const URL = '/api/churches';

/** Starts the service as in the browser or on the server, answering this visitor's request. */
function start(platform: 'browser' | 'server', request: Request | null, apiBaseUrl: string | null) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: apiBaseUrl },
      { provide: PLATFORM_ID, useValue: platform },
      { provide: REQUEST, useValue: request },
    ],
  });
  TestBed.inject(ChurchService);
  TestBed.tick();
  return TestBed.inject(HttpTestingController);
}

describe('ChurchService', () => {
  it('asks for the churches in the browser', () => {
    start('browser', null, '').expectOne(URL);
  });

  it('asks for them on the server when it renders a page for a visitor', () => {
    start('server', new Request('http://localhost/churches'), '').expectOne(URL);
  });

  it('asks for nothing at build time: that list would stay in the page for ever', () => {
    start('server', null, '').expectNone(URL);
  });

  it('asks for nothing without a backend', () => {
    start('browser', null, null).expectNone(URL);
  });
});
