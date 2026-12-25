import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SelectOption } from '../select-option/select-option';
import { Select } from './select';

@Component({
  imports: [Select, SelectOption],
  template: `
    <app-select placeholder="Choose a role" [(value)]="role">
      <app-select-option label="All roles" [value]="empty()"></app-select-option>
      <app-select-option label="Owners" value="owner"></app-select-option>
    </app-select>
  `,
})
class TestHost {
  public readonly empty = signal<string | null | undefined>(undefined);
  public readonly role = signal<string | null | undefined>('owner');
}

describe('Select', () => {
  let fixture: ComponentFixture<TestHost>;

  function trigger(): HTMLButtonElement {
    return (fixture.nativeElement as HTMLElement).querySelector('app-select button')!;
  }

  /** The menu is a CDK overlay, at the end of <body>. */
  function option(label: string): HTMLElement {
    return [...document.querySelectorAll<HTMLElement>('[role=option]')].find((o) =>
      o.textContent!.includes(label),
    )!;
  }

  it.each([undefined, null, ''])('can go back to an option whose value is %j', async (empty) => {
    fixture = TestBed.createComponent(TestHost);
    fixture.componentInstance.empty.set(empty);
    await fixture.whenStable();
    expect(trigger().textContent).toContain('Owners');

    trigger().click();
    await fixture.whenStable();
    expect(option('All roles').getAttribute('aria-selected')).toBe('false');
    option('All roles').click();
    await fixture.whenStable();

    expect(fixture.componentInstance.role()).toBe(empty);
    expect(trigger().textContent).toContain('All roles');
    expect(option('All roles').getAttribute('aria-selected')).toBe('true');
    expect(option('Owners').getAttribute('aria-selected')).toBe('false');
  });
});
