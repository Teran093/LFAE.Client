import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField, required } from '@angular/forms/signals';
import { DateField } from './date-field';

@Component({
  imports: [DateField, FormField],
  template: `
    <label for="day">Day</label>
    <app-date-field
      inputId="day"
      [formField]="day"
      [earliest]="earliest()"
      [latest]="latest()"
    ></app-date-field>
  `,
})
class TestHost {
  public readonly value = signal('2026-12-16');
  public readonly day = form(this.value, (path) => required(path, { message: 'Missing.' }));
  public readonly earliest = signal('');
  public readonly latest = signal('');
}

describe('DateField', () => {
  let fixture: ComponentFixture<TestHost>;
  let host: HTMLElement;
  let page: TestHost;

  beforeEach(async () => {
    fixture = TestBed.createComponent(TestHost);
    page = fixture.componentInstance;
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await fixture.whenStable();
  });

  function input(): HTMLInputElement {
    return host.querySelector('input')!;
  }

  function opener(): HTMLButtonElement {
    return host.querySelector('button[aria-haspopup]')!;
  }

  function calendar(): HTMLElement | null {
    return document.querySelector('[role=dialog]');
  }

  function title(): string {
    return calendar()!.querySelector('h2')!.textContent!.trim();
  }

  function calendarButton(name: string): HTMLButtonElement {
    return [...calendar()!.querySelectorAll('button')].find(
      (b) => (b.getAttribute('aria-label') ?? b.textContent!.trim()) === name,
    )!;
  }

  /** The day with the keyboard focus. */
  function focused(): string | null {
    return document.activeElement!.getAttribute('aria-label');
  }

  async function type(text: string): Promise<void> {
    input().value = text;
    input().dispatchEvent(new Event('input'));
    input().dispatchEvent(new Event('change'));
    input().dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function open(): Promise<void> {
    opener().click();
    await fixture.whenStable();
  }

  async function press(key: string, shiftKey = false): Promise<KeyboardEvent> {
    const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  }

  describe('typing', () => {
    it('shows the day first, and keeps what is typed as an ISO date', async () => {
      expect(input().value).toBe('16/12/2026');
      await type('1/2/27');
      expect(page.value()).toBe('2027-02-01');
      expect(input().value).toBe('01/02/2027');
    });

    it('tidies up the same day written another way', async () => {
      await type('16.12.26');
      expect(input().value).toBe('16/12/2026');
    });

    it('leaves in the box what it cannot read, and makes the form invalid', async () => {
      await type('31/02/2027');
      expect(input().value).toBe('31/02/2027');
      expect(input().getAttribute('aria-invalid')).toBe('true');
      expect(page.day().errors()[0].message).toBe('Enter a day like 25/12/2026.');
      expect(page.value()).toBe('2026-12-16');

      await type('28/02/2027');
      expect(page.day().valid()).toBe(true);
      expect(page.value()).toBe('2027-02-28');
    });

    it('says it cannot read it before saying it is missing', async () => {
      await type('');
      expect(page.value()).toBe('');
      expect(page.day().errors()[0].message).toBe('Missing.');
      await type('soon');
      expect(page.day().errors()[0].message).toBe('Enter a day like 25/12/2026.');
    });

    it('is empty after resetting the form, even with something unreadable', async () => {
      await type('soon');
      page.day().reset('');
      await fixture.whenStable();
      expect(input().value).toBe('');
    });

    it('tells screen readers that it is required', () => {
      expect(input().getAttribute('aria-required')).toBe('true');
    });
  });

  describe('the calendar', () => {
    it('opens on the chosen day', async () => {
      await open();
      expect(title()).toBe('December 2026');
      expect(focused()).toBe('Wednesday 16 December 2026');
      expect(document.activeElement!.getAttribute('aria-pressed')).toBe('true');
      expect(opener().getAttribute('aria-expanded')).toBe('true');
    });

    it('chooses a day, closes and gives the focus back', async () => {
      await open();
      calendarButton('Friday 18 December 2026').click();
      await fixture.whenStable();
      expect(page.value()).toBe('2026-12-18');
      expect(input().value).toBe('18/12/2026');
      expect(calendar()).toBeNull();
      expect(document.activeElement).toBe(opener());
    });

    it('replaces an unreadable text, also with the day there was before', async () => {
      await type('soon');
      await open();
      calendarButton('Wednesday 16 December 2026').click();
      await fixture.whenStable();
      expect(input().value).toBe('16/12/2026');
      expect(page.day().valid()).toBe(true);
    });

    it.each([
      ['ArrowRight', false, 'Thursday 17 December 2026'],
      ['ArrowLeft', false, 'Tuesday 15 December 2026'],
      ['ArrowDown', false, 'Wednesday 23 December 2026'],
      ['ArrowUp', false, 'Wednesday 9 December 2026'],
      ['Home', false, 'Monday 14 December 2026'],
      ['End', false, 'Sunday 20 December 2026'],
      ['PageDown', false, 'Saturday 16 January 2027'],
      ['PageUp', false, 'Monday 16 November 2026'],
      ['PageDown', true, 'Thursday 16 December 2027'],
      ['PageUp', true, 'Tuesday 16 December 2025'],
    ])('moves with %s (shift: %s) to %s', async (key, shift, day) => {
      await open();
      await press(key, shift);
      expect(focused()).toBe(day);
    });

    it('chooses with Enter the day the arrows went to, before the focus gets there', async () => {
      await open();
      for (const key of ['ArrowRight', 'Enter']) {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        document.activeElement!.dispatchEvent(event);
      }
      await fixture.whenStable();
      expect(page.value()).toBe('2026-12-17');
      expect(calendar()).toBeNull();
    });

    it('closes with Esc without closing the dialog around it, and changes nothing', async () => {
      await open();
      await press('ArrowRight');
      const event = await press('Escape');
      expect(event.defaultPrevented).toBe(true);
      expect(calendar()).toBeNull();
      expect(page.value()).toBe('2026-12-16');
      expect(document.activeElement).toBe(opener());
    });

    it('changes the month and the year with its buttons, keeping the focus on them', async () => {
      await open();
      const next = calendarButton('Next month');
      next.focus();
      next.click();
      await fixture.whenStable();
      expect(title()).toBe('January 2027');
      expect(document.activeElement).toBe(next);
      calendarButton('Previous year').click();
      await fixture.whenStable();
      expect(title()).toBe('January 2026');
    });

    it('closes with its own button and with a click outside', async () => {
      await open();
      opener().click();
      await fixture.whenStable();
      expect(calendar()).toBeNull();

      await open();
      document.body.click();
      await fixture.whenStable();
      expect(calendar()).toBeNull();
    });

    it('closes when going back to the box to type', async () => {
      await open();
      input().focus();
      await fixture.whenStable();
      expect(calendar()).toBeNull();
      expect(document.activeElement).toBe(input());
    });

    it('offers only the days between the limits', async () => {
      page.earliest.set('2026-12-15');
      page.latest.set('2027-01-10');
      await open();
      expect(calendarButton('Monday 14 December 2026').disabled).toBe(true);
      expect(calendarButton('Tuesday 15 December 2026').disabled).toBe(false);
      expect(calendarButton('Previous month').getAttribute('aria-disabled')).toBe('true');
      calendarButton('Previous month').click();
      await press('ArrowUp');
      expect(focused()).toBe('Tuesday 15 December 2026');
      await press('PageDown', true);
      expect(focused()).toBe('Sunday 10 January 2027');
      expect(calendarButton('Next year').getAttribute('aria-disabled')).toBe('true');
    });

    it('marks today, and opens there when there is no day', async () => {
      vi.useFakeTimers({ now: new Date('2026-12-28T12:00:00Z'), toFake: ['Date'] });
      page.value.set('');
      await open();
      expect(focused()).toBe('Monday 28 December 2026');
      expect(document.activeElement!.getAttribute('aria-current')).toBe('date');
      expect(calendar()!.querySelector('[aria-pressed]')).toBeNull();
      vi.useRealTimers();
    });
  });
});
