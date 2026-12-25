import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SaveBar } from './save-bar';

describe('SaveBar', () => {
  let fixture: ComponentFixture<SaveBar>;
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
    fixture = TestBed.createComponent(SaveBar);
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

  it('announces the progress and the error', async () => {
    fixture.componentRef.setInput('status', 'Unsaved changes');
    fixture.componentRef.setInput('error', "It couldn't be saved.");
    await fixture.whenStable();
    expect(host.querySelector('[role=status]')!.textContent).toContain('Unsaved changes');
    expect(host.querySelector('[role=alert]')!.textContent).toContain("couldn't be saved");
  });
});
