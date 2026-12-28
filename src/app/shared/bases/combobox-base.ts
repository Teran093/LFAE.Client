import {
  afterRenderEffect,
  computed,
  Directive,
  ElementRef,
  input,
  output,
  Signal,
  signal,
  viewChild,
} from '@angular/core';

/**
 * Shared behavior of the text boxes with a list of choices below (Combobox, TimeField): the open
 * list, the keyboard and the focus, which never leaves the text box. The template needs `#input`
 * and, on the list, `#list`.
 */
@Directive()
export abstract class ComboboxBase<T> {
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly list = viewChild<ElementRef<HTMLUListElement>>('list');

  public readonly inputId = input.required<string>();
  /** Id of the text that describes the field, e.g. its error. */
  public readonly describedBy = input<string | null>(null);
  // Set by [formField]
  public readonly invalid = input(false);
  public readonly touched = input(false);
  public readonly required = input(false);
  /** Tells [formField] that the user has left the field. */
  public readonly touch = output<void>();

  protected readonly isOpen = signal(false);
  /** What the user is typing; null when not searching: the box shows the chosen option. */
  protected readonly query = signal<string | null>(null);
  protected readonly activeIndex = signal(0);
  protected readonly showsList = computed(() => this.isOpen() && this.results().length > 0);

  /** The options to show, already narrowed by the query. */
  protected abstract readonly results: Signal<readonly T[]>;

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
    const chosenIndex = this.results().findIndex((option) => this.isChosen(option));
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
          const active = this.active();
          if (active !== undefined) {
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

  /** The option marked in the list: the one Enter chooses. */
  protected active(): T | undefined {
    return this.results()[this.activeIndex()];
  }

  protected closeList(): void {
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

  /** Keeps an option as the value and closes the list. */
  protected abstract choose(option: T): void;
  protected abstract isChosen(option: T): boolean;
}
