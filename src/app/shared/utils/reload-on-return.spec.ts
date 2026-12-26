import { httpResource, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { reloadOnReturn } from './reload-on-return';

const MINUTE = 60_000;

@Component({
  template: `@if (list.error()) {
      failed
    }
    @for (item of list.hasValue() ? list.value() : []; track item) {
      {{ item }}
    }`,
})
class ListPage {
  public readonly list = httpResource<string[]>(() => '/list', { defaultValue: [] });

  constructor() {
    reloadOnReturn(this.list);
  }
}

describe('reloadOnReturn', () => {
  let fixture: ComponentFixture<ListPage>;
  let backend: HttpTestingController;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(ListPage);
    backend = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    backend.expectOne('/list').flush(['Madrid']);
    await settle();
  });

  afterEach(() => {
    backend.verify();
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.querySelector('dialog')?.remove();
  });

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
    fixture.detectChanges();
  }

  function text(): string {
    return (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ').trim();
  }

  function show(state: DocumentVisibilityState): void {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
    document.dispatchEvent(new Event('visibilitychange'));
  }

  /** Goes to another tab for this long, and comes back. */
  function leaveFor(ms: number): void {
    show('hidden');
    vi.setSystemTime(Date.now() + ms);
    show('visible');
    TestBed.tick();
  }

  it('loads the list again after a while away, showing the old one meanwhile', async () => {
    leaveFor(MINUTE);
    const request = backend.expectOne('/list');
    fixture.detectChanges();
    expect(text()).toBe('Madrid');
    request.flush(['Madrid', 'Porto']);
    await settle();
    expect(text()).toBe('Madrid Porto');
  });

  it('does nothing after a quick look at another tab', () => {
    leaveFor(MINUTE - 1);
    backend.expectNone('/list');
  });

  it('keeps the list when it could not be loaded, and tries again the next time', async () => {
    leaveFor(MINUTE);
    backend.expectOne('/list').error(new ProgressEvent('error'));
    await settle();
    expect(text()).toBe('Madrid');

    leaveFor(MINUTE);
    backend.expectOne('/list').flush(['Porto']);
    await settle();
    expect(text()).toBe('Porto');
  });

  it('still shows the error of any other reload', async () => {
    fixture.componentInstance.list.reload();
    TestBed.tick();
    backend.expectOne('/list').error(new ProgressEvent('error'));
    await settle();
    expect(text()).toBe('failed');
  });

  it('changes nothing under an open dialog', () => {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.append(dialog);
    leaveFor(MINUTE);
    backend.expectNone('/list');
  });

  it('stops with the page', () => {
    fixture.destroy();
    leaveFor(MINUTE);
    backend.expectNone('/list');
  });
});
