import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  viewChild,
} from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { CountrySummary } from '../../../core/models/country';
import { ChurchContact } from '../../../core/models/dashboard-church';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { formatDateRange, todayIso } from '../../../shared/utils/dates';
import { phonePrefix } from '../../../shared/utils/phone-prefixes';
import { DateField } from '../date-field/date-field';
import {
  asksWhoItIs,
  ChurchContactModel,
  needsConsent,
  toContactModel,
} from './church-contact-model';

/**
 * The person the church publishes as its contact, inside the church form. It asks for their consent
 * only when the change needs one.
 */
@Component({
  imports: [Button, DateField, FormField, IconDirective, NgTemplateOutlet],
  selector: 'app-church-contact',
  templateUrl: './church-contact.html',
  host: { class: 'block' },
})
export class ChurchContactSection {
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private readonly nameBox = viewChild<ElementRef<HTMLInputElement>>('nameBox');
  private readonly injector = inject(Injector);

  public readonly contact = input.required<FieldTree<ChurchContactModel>>();
  /** The contact as it is stored; null when the church has none. */
  public readonly saved = input.required<ChurchContact | null>();

  /** The country chosen in the form, for the phone's hint. */
  public readonly country = input<CountrySummary>();

  private readonly value = computed(() => this.contact()().value());
  protected readonly exists = computed(() => this.value().exists);
  protected readonly asksWhoItIs = computed(() => asksWhoItIs(this.value(), this.saved()));
  protected readonly needsConsent = computed(() => needsConsent(this.value(), this.saved()));

  // TODO: i18n
  protected readonly phoneHint = computed(() => {
    const country = this.country();
    const prefix = country && phonePrefix(country.code);
    const example = prefix ? ` (${country.name}: ${prefix})` : '';
    return `Start with + and the country code${example}.`;
  });

  /** Nobody can have agreed later than today. */
  protected readonly today = todayIso();

  /** The day of the current consent: "1 December 2026". */
  protected readonly agreedOn = computed(() => {
    const saved = this.saved();
    return saved && formatDateRange(saved.currentConsent.givenAt);
  });

  /** Shows the fields: empty ones, or the contact that was going to be removed. */
  protected show(): void {
    this.contact().exists().value.set(true);
    // The field only exists after the next render
    afterNextRender(() => this.nameBox()?.nativeElement.focus(), { injector: this.injector });
  }

  /** A saved contact is only deleted when the church is saved, so this can be undone until then. */
  protected remove(): void {
    this.contact()().reset({ ...toContactModel(this.saved()), exists: false });
    // The pressed button is gone, so the keyboard focus needs another place
    this.title().nativeElement.focus();
  }
}
