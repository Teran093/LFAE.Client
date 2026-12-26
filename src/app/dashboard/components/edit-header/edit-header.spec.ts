import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EditHeader } from './edit-header';

describe('EditHeader', () => {
  let fixture: ComponentFixture<EditHeader>;
  let host: HTMLElement;
  let form: HTMLFormElement;
  let submitted: number;

  beforeEach(async () => {
    submitted = 0;
    form = document.createElement('form');
    form.id = 'test-form';
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted++;
    });
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(EditHeader);
    fixture.componentRef.setInput('heading', 'Church in Madrid');
    fixture.componentRef.setInput('backLink', '/dashboard/churches');
    fixture.componentRef.setInput('backLabel', 'All churches');
    fixture.componentRef.setInput('formId', 'test-form');
    fixture.componentRef.setInput('label', 'Save church');
    host = fixture.nativeElement as HTMLElement;
    document.body.append(form, host);
    await fixture.whenStable();
  });

  afterEach(() => form.remove());

  it('submits a form it is outside of', () => {
    const button = host.querySelector('button')!;
    expect(button.textContent!.trim()).toBe('Save church');
    button.click();
    expect(submitted).toBe(1);
  });

  it('waits while busy, without losing the focus', async () => {
    const button = host.querySelector('button')!;
    button.focus();
    fixture.componentRef.setInput('busy', true);
    await fixture.whenStable();
    expect(button.textContent!.trim()).toBe('Saving…');
    button.click();
    expect(submitted).toBe(0);
    expect(document.activeElement).toBe(button);
  });

  it('says where it goes back to and what is being edited', () => {
    expect(host.querySelector('h1')!.textContent).toContain('Church in Madrid');
    const back = host.querySelector('a')!;
    expect(back.getAttribute('href')).toBe('/dashboard/churches');
    expect(back.textContent!.trim()).toBe('All churches');
  });

  it('announces how the saving goes', async () => {
    fixture.componentRef.setInput('status', 'Unsaved changes');
    await fixture.whenStable();
    expect(host.querySelector('[role=status]')!.textContent).toContain('Unsaved changes');
  });

  it('has no button when there is nothing to save, as for contributors', async () => {
    fixture.componentRef.setInput('formId', null);
    await fixture.whenStable();
    expect(host.querySelector('button')).toBeNull();
  });
});
