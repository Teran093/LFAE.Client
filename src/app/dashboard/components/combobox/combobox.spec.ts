import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Combobox, ComboboxOption } from './combobox';

@Component({
  imports: [Combobox],
  template: `
    <label for="country">Country</label>
    <app-combobox
      inputId="country"
      [options]="options"
      [value]="value()"
      (valueChange)="value.set($event)"
    ></app-combobox>
  `,
})
class TestHost {
  public readonly options: ComboboxOption[] = [
    { value: 'AT', label: 'Austria', keywords: ['AT'] },
    { value: 'BE', label: 'Belgium', keywords: ['BE', 'Bélgica'] },
    { value: 'IN', label: 'India', keywords: ['IN'] },
    { value: 'ES', label: 'Spain', keywords: ['ES', 'España'] },
  ];
  public readonly value = signal('');
}

describe('Combobox', () => {
  let fixture: ComponentFixture<TestHost>;
  let host: HTMLElement;

  beforeEach(async () => {
    // jsdom has no layout, so it lacks scrollIntoView
    Element.prototype.scrollIntoView ??= () => undefined;
    fixture = TestBed.createComponent(TestHost);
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
    const event = new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true });
    input().dispatchEvent(event);
    await fixture.whenStable();
    return event;
  }

  async function blur(): Promise<void> {
    input().dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  it('is closed at first and opens with every option on click', async () => {
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(options()).toEqual([]);

    input().click();
    await fixture.whenStable();

    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(options()).toHaveLength(4);
  });

  it('ignores case and accents, and also finds the keywords', async () => {
    await type('SPA');
    expect(options()).toEqual(['Spain']);
    await type('espana');
    expect(options()).toEqual(['Spain']);
    await type('be');
    expect(options()).toEqual(['Belgium']);
  });

  it('puts the names that start with the text first', async () => {
    await type('i');
    expect(options()[0]).toBe('India');
    expect(options()).toContain('Austria');
  });

  it('chooses with the arrows and Enter, without sending the form', async () => {
    await type('i');
    expect(active()).toBe('India');
    await press('ArrowDown');
    expect(active()).toBe('Austria');

    const enter = await press('Enter');

    expect(enter.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.value()).toBe('AT');
    expect(input().value).toBe('Austria');
    expect(options()).toEqual([]);
    // Closed again: Enter sends the form as in any other field
    expect((await press('Enter')).defaultPrevented).toBe(false);
  });

  it('goes around at both ends of the list', async () => {
    await press('ArrowDown');
    expect(active()).toBe('Austria');
    await press('ArrowUp');
    expect(active()).toBe('Spain');
    await press('ArrowDown');
    expect(active()).toBe('Austria');
  });

  it('chooses with a click', async () => {
    await type('spain');
    document.querySelector<HTMLElement>('[role=option]')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('ES');
    expect(input().value).toBe('Spain');
  });

  it('closes the list with Esc, and only then lets Esc close the dialog around it', async () => {
    await type('spain');
    expect((await press('Escape')).defaultPrevented).toBe(true);
    expect(options()).toEqual([]);
    expect((await press('Escape')).defaultPrevented).toBe(false);
  });

  it('puts the chosen name back when the search is left unfinished', async () => {
    fixture.componentInstance.value.set('ES');
    await fixture.whenStable();
    await type('bel');
    await blur();
    expect(input().value).toBe('Spain');
    expect(fixture.componentInstance.value()).toBe('ES');
  });

  it('chooses a full name typed without picking it from the list', async () => {
    await type('belgium');
    await blur();
    expect(fixture.componentInstance.value()).toBe('BE');
    expect(input().value).toBe('Belgium');
  });

  it('says so when nothing matches', async () => {
    await type('zzz');
    expect(host.querySelector('[role=status]')!.textContent).toContain('No results');
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });
});
