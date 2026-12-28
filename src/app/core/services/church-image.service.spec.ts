import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { appConfig } from '../../app.config';
import { API_BASE_URL } from '../tokens/api-base-url';
import { ChurchImageService } from './church-image.service';

const URL = '/api/dashboard/churches/1';
const TEXTS = [{ languageCode: 'en', altText: 'People singing', caption: null }];
const FRAMING = { focusX: 30, focusY: 20, zoom: 1.4 };
const PHOTO = { id: '5', url: 'x.webp', width: 1200, height: 900, translations: TEXTS };

describe('ChurchImageService', () => {
  function setUp(baseUrl: string | null): {
    service: ChurchImageService;
    backend: HttpTestingController;
  } {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: baseUrl },
      ],
    });
    return {
      service: TestBed.inject(ChurchImageService),
      backend: TestBed.inject(HttpTestingController),
    };
  }

  function readText(blob: Blob): Promise<string> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsText(blob);
    });
  }

  it('uploads the photo and its texts in one request, the texts marked as JSON', async () => {
    const { service, backend } = setUp('');
    const answer = firstValueFrom(service.upload('1', 'cover', new Blob(['webp']), TEXTS, FRAMING));
    const sent = backend.expectOne({ method: 'POST', url: `${URL}/images` });
    const form = sent.request.body as FormData;
    const data = form.get('data') as Blob;
    expect(await readText(form.get('file') as Blob)).toBe('webp');
    expect(data.type).toBe('application/json');
    expect(JSON.parse(await readText(data))).toEqual({
      kind: 'cover',
      translations: TEXTS,
      framing: FRAMING,
    });

    sent.flush(PHOTO);
    expect(await answer).toEqual(PHOTO);
  });

  it('edits a photo, reorders the gallery and deletes a photo', () => {
    const { service, backend } = setUp('');
    service.update('1', '5', TEXTS, FRAMING).subscribe();
    const texts = backend.expectOne({ method: 'PUT', url: `${URL}/images/5` });
    expect(texts.request.body).toEqual({ translations: TEXTS, framing: FRAMING });

    service.reorderGallery('1', ['6', '5']).subscribe();
    const order = backend.expectOne({ method: 'PUT', url: `${URL}/gallery` });
    expect(order.request.body).toEqual({ imageIds: ['6', '5'] });

    service.delete('1', '5').subscribe();
    backend.expectOne({ method: 'DELETE', url: `${URL}/images/5` });
  });

  it('fails without a backend', async () => {
    const { service } = setUp(null);
    await expect(firstValueFrom(service.delete('1', '5'))).rejects.toBeDefined();
  });
});
