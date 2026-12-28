import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField, required } from '@angular/forms/signals';
import { TimeField } from './time-field';

@Component({
  imports: [TimeField, FormField],
  template: `
    <label for="time">Time</label>
    <app-time-field inputId="time" [formField]="time"></app-time-field>
  `,
})
class TestHost {
  public readonly value = signal('');
  public readonly time = form(this.value, (path) => required(path, { message: 'Missing.' }));
}

describe('TimeField', () => {
  let fixture: ComponentFixture<TestHost>;
  let host: HTMLElement;
  let page: TestHost;

  beforeEach(async () => {
    // jsdom has no layout, so it lacks scrollIntoView
    Element.prototype.scrollIntoView ??= () => undefined;
    fixture = TestBed.createComponent(TestHost);
    page = fixture.componentInstance;
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await fixture.whenStable();
  });

  function input(): HTMLInputElement {
    return host.querySelector('input')!;
  }

  function options(): string[] {
    return [...document.querySelectorAll('[role=option]')].map((o) => o.textContent!.trim());
  }

  /** The option aria-activedescendant points to: the one Enter chooses. */
  function active(): string | undefined {
    const id = input().getAttribute('aria-activedescendant');
    return id ? document.getElementById(id)?.textContent?.trim() : undefined;
  }

  async function type(text: string): Promise<void> {
    input().value = text;
    input().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function press(key: string): Promise<KeyboardEvent> {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    input().dispatchEvent(event);
    await fixture.whenStable();
    return event;
  }

  async function leave(): Promise<void> {
    input().dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function open(): Promise<void> {
    input().click();
    await fixture.whenStable();
  }

  it('opens the whole list on the chosen time', async () => {
    page.value.set('19:30');
    await fixture.whenStable();
    await open();
    expect(options()).toHaveLength(24 * 4);
    expect(active()).toBe('19:30');
  });

  it('keeps in its place a chosen time that is not a quarter', async () => {
    page.value.set('19:10');
    await fixture.whenStable();
    await open();
    const index = options().indexOf('19:10');
    expect(options().slice(index - 1, index + 2)).toEqual(['19:00', '19:10', '19:15']);
    expect(active()).toBe('19:10');
  });

  it('narrows the list while typing and chooses with the keyboard', async () => {
    await type('19');
    expect(options()).toEqual(['19:00', '19:15', '19:30', '19:45']);
    await press('ArrowDown');
    const enter = await press('Enter');
    expect(enter.defaultPrevented).toBe(true);
    expect(page.value()).toBe('19:15');
    expect(input().value).toBe('19:15');
    expect(options()).toEqual([]);
  });

  it('chooses with a click', async () => {
    await type('19');
    document.querySelectorAll<HTMLElement>('[role=option]')[2].click();
    await fixture.whenStable();
    expect(page.value()).toBe('19:30');
  });

  it('takes any time typed when leaving the field', async () => {
    await type('1910');
    await leave();
    expect(page.value()).toBe('19:10');
    expect(input().value).toBe('19:10');
  });

  it('takes the time marked in the list when leaving after typing', async () => {
    await type('19');
    await press('ArrowDown');
    await leave();
    expect(page.value()).toBe('19:15');
  });

  it('changes nothing when leaving without typing', async () => {
    page.value.set('19:30');
    await open();
    await press('ArrowDown');
    await leave();
    expect(page.value()).toBe('19:30');
  });

  it('changes nothing with Esc, which does not reach the dialog around it', async () => {
    page.value.set('19:30');
    await fixture.whenStable();
    await type('8');
    const event = await press('Escape');
    expect(event.defaultPrevented).toBe(true);
    await leave();
    expect(input().value).toBe('19:30');
    expect(page.value()).toBe('19:30');
  });

  it('can be emptied', async () => {
    page.value.set('19:30');
    await fixture.whenStable();
    await type('');
    await leave();
    expect(page.value()).toBe('');
    expect(page.time().errors()[0].message).toBe('Missing.');
  });

  it('leaves in the box what it cannot read, and makes the form invalid', async () => {
    await type('25:00');
    expect(document.querySelector('[role=status]')!.textContent).toContain('like 19:30');
    await leave();
    expect(input().value).toBe('25:00');
    expect(input().getAttribute('aria-invalid')).toBe('true');
    expect(page.time().errors()[0].message).toBe('Enter a time like 19:30.');

    await type('15:00');
    await leave();
    expect(page.time().valid()).toBe(true);
  });
});
