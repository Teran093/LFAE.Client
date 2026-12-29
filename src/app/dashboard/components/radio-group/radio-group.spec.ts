import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField } from '@angular/forms/signals';
import { RadioGroup } from './radio-group';

@Component({
  imports: [RadioGroup, FormField],
  template: `
    <app-radio-group
      groupName="size"
      legend="Size"
      [options]="options"
      [formField]="size"
    ></app-radio-group>
  `,
})
class TestHost {
  public readonly options = [
    { value: 'small', label: 'Small' },
    { value: 'large', label: 'Large', description: 'For halls.' },
  ];
  public readonly value = signal('large');
  public readonly size = form(this.value);
}

describe('RadioGroup', () => {
  let fixture: ComponentFixture<TestHost>;
  let radios: HTMLInputElement[];

  beforeEach(async () => {
    fixture = TestBed.createComponent(TestHost);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    radios = [...(fixture.nativeElement as HTMLElement).querySelectorAll('input')];
  });

  it('marks the value, and changes it', async () => {
    expect(radios.map((radio) => radio.checked)).toEqual([false, true]);
    expect(new Set(radios.map((radio) => radio.name))).toEqual(new Set(['size']));
    radios[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('small');
  });

  it('follows a change made from outside', async () => {
    radios[0].click();
    await fixture.whenStable();
    fixture.componentInstance.value.set('large');
    await fixture.whenStable();
    expect(radios.map((radio) => radio.checked)).toEqual([false, true]);
  });

  it('takes the focus on the chosen option', () => {
    fixture.componentInstance.size().focusBoundControl();
    expect(document.activeElement).toBe(radios[1]);
  });
});
