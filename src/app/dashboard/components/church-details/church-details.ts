import { Component, computed, input } from '@angular/core';
import { CountrySummary } from '../../../core/models/country';
import { DashboardChurch } from '../../../core/models/dashboard-church';
import { Language } from '../../../core/models/language';
import { MeetingTypeSummary } from '../../../core/models/meeting-type';
import { PhotoFraming } from '../../../shared/directives/photo-framing.directive';
import { formatMeetingTime } from '../../../shared/utils/churches';
import { formatDateRange } from '../../../shared/utils/dates';
import { formatCoordinates } from '../../../shared/utils/coordinates';

/** A church to read, for the people who can't edit it. */
@Component({
  imports: [PhotoFraming],
  selector: 'app-church-details',
  templateUrl: './church-details.html',
  host: { class: 'block' },
})
export class ChurchDetails {
  public readonly church = input.required<DashboardChurch>();
  public readonly languages = input.required<Language[]>();
  public readonly countries = input.required<CountrySummary[]>();
  public readonly meetingTypes = input.required<MeetingTypeSummary[]>();

  /** The meetings with their type's name, e.g. "Sunday at 10:00". */
  protected readonly meetings = computed(() =>
    this.church().meetings.map((meeting) => ({
      type: this.meetingTypes().find((type) => type.id === meeting.meetingTypeId)?.name,
      when: formatMeetingTime(meeting),
    })),
  );

  /** The day the contact agreed to be published: "1 December 2026". */
  protected readonly agreedOn = computed(() => {
    const contact = this.church().contact;
    return contact && formatDateRange(contact.currentConsent.givenAt);
  });

  protected readonly countryName = computed(() => {
    const code = this.church().countryCode;
    return this.countries().find((country) => country.code === code)?.name ?? code;
  });

  protected readonly coordinates = computed(() => {
    const { latitude, longitude } = this.church();
    if (latitude === null || longitude === null) {
      return null;
    }
    return formatCoordinates(latitude, longitude);
  });

  /** The cover first, then the gallery, with their texts in the default language. */
  protected readonly photos = computed(() => {
    const { cover, gallery } = this.church();
    return [...(cover ? [cover] : []), ...gallery].map((photo) => ({
      ...photo,
      isCover: photo === cover,
      altText: photo.translations[0]?.altText,
      caption: photo.translations[0]?.caption,
    }));
  });

  /** The texts with their language's name, the descriptions split into paragraphs. */
  protected readonly texts = computed(() =>
    this.church().translations.map((texts) => ({
      ...texts,
      language:
        this.languages().find((language) => language.code === texts.languageCode)?.name ??
        texts.languageCode,
      paragraphs: texts.description?.split(/\n\s*\n/) ?? [],
    })),
  );
}
