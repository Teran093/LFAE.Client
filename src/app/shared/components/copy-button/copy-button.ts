import { Component, DOCUMENT, inject, input, signal } from '@angular/core';
import { IconDirective } from '../../directives/icon.directive';

type CopyState = 'idle' | 'copied' | 'failed';

/** Copies a value (an IBAN, a phone number) and confirms it on the button and to screen readers. */
@Component({
  imports: [IconDirective],
  selector: 'app-copy-button',
  templateUrl: './copy-button.html',
  host: { class: 'block' },
})
export class CopyButton {
  public value = input.required<string>();
  /** Visible label, e.g. "Copy IBAN". */
  public label = input.required<string>();
  /** For dark backgrounds (navy panels). */
  public onDark = input(false);

  protected readonly state = signal<CopyState>('idle');
  private readonly document = inject(DOCUMENT);
  private resetTimer?: ReturnType<typeof setTimeout>;

  /** Only runs after a click, so it never touches the clipboard during SSR. */
  protected async copy(): Promise<void> {
    // Spaces make IBANs readable, but banking apps expect them without
    const text = this.value().replace(/\s+/g, '');
    try {
      await this.document.defaultView?.navigator.clipboard.writeText(text);
      this.state.set('copied');
    } catch {
      this.state.set('failed');
    }
    clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => this.state.set('idle'), 2500);
  }
}
