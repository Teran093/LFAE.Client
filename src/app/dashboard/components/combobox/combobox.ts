import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { IconDirective } from '../../../shared/directives/icon.directive';

/** One choice of a Combobox. */
export interface ComboboxOption {
  value: string;
  label: string;
  /** Other texts that find it, e.g. its code or its name in another language. */
  keywords?: string[];
}

/** "Bélgica" -> "belgica", so a search ignores case and accents. */
function normalize(text: string): string {
  // NFD splits "é" into "e" and its accent; \p{M} matches the accents
  return text.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
}

/**
 * Select with search, for lists too long to scroll. Bind it to a Signal Forms field or to
 * `[(value)]` ("" means nothing chosen), and give it a `<label>` whose `for` is `inputId`.
 * The list floats over the page. appOverlay can't open it: it turns its host into a button, and
 * its panel goes at the end of <body>, which a modal <dialog> blocks.
 */
@Component({
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, IconDirective],
  selector: 'app-combobox',
  templateUrl: './combobox.html',
  host: { class: 'block' },
})
export class Combobox implements FormValueControl<string> {
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly list = viewChild<ElementRef<HTMLUListElement>>('list');

  public readonly inputId = input.required<string>();
  public readonly options = input.required<ComboboxOption[]>();
  public readonly placeholder = input('');
  /** Id of the text that describes the field, e.g. its error. */
  public readonly describedBy = input<string | null>(null);
  // Set by [formField]
  public readonly invalid = input(false);
  public readonly touched = input(false);
  public readonly value = model('');
  /** Tells [formField] that the user has left the field. */
  public readonly touch = output<void>();

  protected readonly isOpen = signal(false);
  /** What the user is typing; null when not searching: the box shows the chosen option. */
  private readonly query = signal<string | null>(null);
  protected readonly activeIndex = signal(0);

  protected readonly text = computed(() => this.query() ?? this.chosen()?.label ?? '');

  protected readonly results = computed(() => {
    const query = normalize(this.query() ?? '');
    if (!query) {
      return this.options();
    }
    const first: ComboboxOption[] = [];
    const rest: ComboboxOption[] = [];
    for (const option of this.options()) {
      const label = normalize(option.label);
      if (label.startsWith(query)) {
        first.push(option);
      } else if (
        label.includes(query) ||
        option.keywords?.some((keyword) => normalize(keyword).startsWith(query))
      ) {
        rest.push(option);
      }
    }
    return [...first, ...rest];
  });

  protected readonly showsList = computed(() => this.isOpen() && this.results().length > 0);

  private readonly chosen = computed(() =>
    this.options().find((option) => option.value === this.value()),
  );

  constructor() {
    // Focus stays on the text box, so the browser doesn't scroll to the active option by itself
    afterRenderEffect(() => {
      const active = this.list()?.nativeElement.children[this.activeIndex()];
      active?.scrollIntoView({ block: 'nearest' });
    });
  }

  /** Also called by Signal Forms to focus the field. */
  public focus(): void {
    this.input().nativeElement.focus();
  }

  protected optionId(index: number): string {
    return `${this.inputId()}-option-${index}`;
  }

  protected open(): void {
    if (this.isOpen()) {
      return;
    }
    this.isOpen.set(true);
    const chosenIndex = this.results().findIndex((option) => option.value === this.value());
    this.activeIndex.set(Math.max(chosenIndex, 0));
  }

  protected onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.isOpen.set(true);
    this.activeIndex.set(0);
  }

  protected onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        if (this.isOpen()) {
          this.moveActive(event.key === 'ArrowDown' ? 1 : -1);
        } else {
          this.open();
        }
        break;
      case 'Enter':
        // While the list is open, Enter chooses instead of sending the form
        if (this.isOpen()) {
          event.preventDefault();
          const active = this.results()[this.activeIndex()];
          if (active) {
            this.choose(active);
          }
        }
        break;
      case 'Escape':
        // Cancelled, so the first Esc closes only the list and not the dialog around it
        if (this.isOpen()) {
          event.preventDefault();
          this.closeList();
        }
        break;
    }
  }

  protected choose(option: ComboboxOption): void {
    this.value.set(option.value);
    this.closeList();
  }

  /** Leaving the field: a full name typed by hand counts as chosen; anything else is dropped. */
  protected onBlur(): void {
    const query = normalize(this.query() ?? '');
    const typed = this.options().find((option) => normalize(option.label) === query);
    if (typed) {
      this.choose(typed);
    } else {
      this.closeList();
    }
    this.touch.emit();
  }

  private closeList(): void {
    this.isOpen.set(false);
    this.query.set(null);
  }

  /** Moves the active option one step, going around at both ends. */
  private moveActive(step: 1 | -1): void {
    const count = this.results().length;
    if (count > 0) {
      this.activeIndex.update((index) => (index + step + count) % count);
    }
  }
}
