import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField, required } from '@angular/forms/signals';
import { TextField } from './text-field';

@Component({
  imports: [TextField, FormField],
  template: `
    <app-text-field
      inputId="title"
      label="Title"
      hint="A short one."
      [rows]="rows()"
      [formField]="title"
    ></app-text-field>
  `,
})
class TestHost {
  public readonly rows = signal(1);
  public readonly value = signal('Old');
  public readonly title = form(this.value, (path) => required(path, { message: 'Enter it.' }));
}

describe('TextField', () => {
  let fixture: ComponentFixture<TestHost>;
  let host: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(TestHost);
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await fixture.whenStable();
  });

  function box(): HTMLInputElement {
    return host.querySelector('#title')!;
  }

  /** The text that aria-describedby points to. */
  function description(): string {
    return document.getElementById(box().getAttribute('aria-describedby')!)!.textContent!.trim();
  }

  it('edits the field, with its label and hint', async () => {
    expect(box().value).toBe('Old');
    expect(host.querySelector('label')!.getAttribute('for')).toBe('title');
    expect(box().getAttribute('aria-required')).toBe('true');
    expect(description()).toBe('A short one.');

    box().value = 'New';
    box().dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.value()).toBe('New');
  });

  it('shows its error in place of the hint, once the person leaves the box', async () => {
    box().value = '';
    box().dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(description()).toBe('A short one.');

    box().dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(description()).toBe('Enter it.');
    expect(box().getAttribute('aria-invalid')).toBe('true');
  });

  it('can have several lines, and takes the focus when the form asks', async () => {
    fixture.componentInstance.rows.set(4);
    await fixture.whenStable();
    expect(box().tagName).toBe('TEXTAREA');
    fixture.componentInstance.title().focusBoundControl();
    expect(document.activeElement).toBe(box());
  });
});
