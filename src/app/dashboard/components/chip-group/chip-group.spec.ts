import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChipGroup } from './chip-group';

describe('ChipGroup', () => {
  let fixture: ComponentFixture<ChipGroup<'all' | 'owner'>>;
  let host: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(ChipGroup<'all' | 'owner'>);
    fixture.componentRef.setInput('label', 'Show');
    fixture.componentRef.setInput('options', [
      { value: 'all', label: 'Everyone' },
      { value: 'owner', label: 'Owners', count: 2 },
    ]);
    fixture.componentRef.setInput('value', 'all');
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function buttons(): HTMLButtonElement[] {
    return [...host.querySelectorAll('button')];
  }

  it('names the group and marks only the chosen chip as pressed', () => {
    expect(host.querySelector('[role=group]')!.getAttribute('aria-label')).toBe('Show');
    expect(buttons().map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
  });

  it('shows a count only when the option has one', () => {
    expect(buttons().map((b) => b.textContent!.replace(/\s+/g, ' ').trim())).toEqual([
      'Everyone',
      'Owners 2',
    ]);
  });

  it('presses the clicked chip and reports it', async () => {
    const changes: string[] = [];
    fixture.componentInstance.value.subscribe((value) => changes.push(value));

    buttons()[1].click();
    await fixture.whenStable();

    expect(changes).toEqual(['owner']);
    expect(buttons()[1].getAttribute('aria-pressed')).toBe('true');
  });
});
