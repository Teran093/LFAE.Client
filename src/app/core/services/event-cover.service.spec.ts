import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { appConfig } from '../../app.config';
import { API_BASE_URL } from '../tokens/api-base-url';
import { EventCoverService } from './event-cover.service';

const URL = '/api/dashboard/events/1/cover';
const TEXTS = [{ languageCode: 'en', altText: 'People singing', caption: null }];
const FRAMING = { focusX: 30, focusY: 20, zoom: 1.4 };

describe('EventCoverService', () => {
  function setUp(baseUrl: string | null): EventCoverService {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: baseUrl },
      ],
    });
    return TestBed.inject(EventCoverService);
  }

  it('uploads the photo with its texts and framing as JSON, edits it and deletes it', async () => {
    const service = setUp('');
    const backend = TestBed.inject(HttpTestingController);
    service.upload('1', new Blob(['webp']), TEXTS, FRAMING).subscribe();
    const form = backend.expectOne({ method: 'POST', url: URL }).request.body as FormData;
    const data = form.get('data') as Blob;
    expect((form.get('file') as File).name).toBe('photo.webp');
    expect(data.type).toBe('application/json');
    const sent = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(JSON.parse(reader.result as string));
      reader.readAsText(data);
    });
    expect(sent).toEqual({ translations: TEXTS, framing: FRAMING });

    service.update('1', '5', TEXTS, FRAMING).subscribe();
    const texts = backend.expectOne({ method: 'PUT', url: `${URL}/5` });
    expect(texts.request.body).toEqual({ translations: TEXTS, framing: FRAMING });

    service.delete('1', '5').subscribe();
    backend.expectOne({ method: 'DELETE', url: `${URL}/5` });
  });

  it('fails without a backend', async () => {
    await expect(firstValueFrom(setUp(null).delete('1', '5'))).rejects.toBeDefined();
  });
});
