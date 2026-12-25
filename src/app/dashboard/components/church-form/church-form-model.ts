import {
  ChurchContact,
  ChurchContactRequest,
  ChurchMeeting,
  ChurchRequest,
  ChurchTranslation,
  ChurchType,
  DashboardChurch,
} from '../../../core/models/dashboard-church';
import { Weekday } from '../../../core/models/church';
import { Language } from '../../../core/models/language';
import { formatCoordinates, parseCoordinates } from '../../../shared/utils/coordinates';

/** A language's texts as the form edits them: a text box holds "", never null. */
export interface ChurchTextsModel {
  languageCode: string;
  name: string;
  city: string;
  description: string;
}

/** A meeting as the form edits it: "" for what isn't chosen yet. */
export interface ChurchMeetingModel {
  meetingTypeId: string;
  weekday: Weekday | '';
  /** "10:30", 24-hour. */
  startTime: string;
}

/** The church as the form edits it. */
export interface ChurchFormModel {
  type: ChurchType;
  countryCode: string;
  city: string;
  address: string;
  /** Latitude and longitude in one box, as Google Maps copies them. */
  coordinates: string;
  meetings: ChurchMeetingModel[];
  translations: ChurchTextsModel[];
  slug: string;
}

/** What the form starts with: the church to edit, or nothing filled in for a new one. */
export function toFormModel(
  church: DashboardChurch | null,
  languages: Language[],
): ChurchFormModel {
  const hasPosition = church && church.latitude !== null && church.longitude !== null;
  return {
    type: church?.type ?? 'church',
    countryCode: church?.countryCode ?? '',
    city: church?.city ?? '',
    address: church?.address ?? '',
    coordinates: hasPosition ? formatCoordinates(church.latitude!, church.longitude!) : '',
    // Copies: Signal Forms marks the items of a list, and these belong to the loaded church
    meetings: (church?.meetings ?? []).map((meeting) => ({ ...meeting })),
    translations: toTextsModel(church?.translations ?? [], languages),
    slug: church?.slug ?? '',
  };
}

/**
 * What the API receives. Saving replaces the whole church, so what this form doesn't edit is sent
 * back as it was: leaving out the contact would delete it.
 */
export function toRequest(model: ChurchFormModel, church: DashboardChurch | null): ChurchRequest {
  const position = parseCoordinates(model.coordinates);
  return {
    type: model.type,
    slug: model.slug.trim(),
    countryCode: model.countryCode,
    city: model.city.trim(),
    address: textOrNull(model.address),
    latitude: position?.latitude ?? null,
    longitude: position?.longitude ?? null,
    translations: filledTexts(model.translations),
    meetings: model.meetings.map(toMeeting),
    contact: church?.contact ? sameContact(church.contact) : null,
  };
}

/**
 * One item per active language, the default first, plus the inactive ones that have texts: saving
 * replaces all of them, so one left out would be deleted.
 */
function toTextsModel(
  translations: ChurchTranslation[],
  languages: Language[],
): ChurchTextsModel[] {
  const saved = new Map(translations.map((texts) => [texts.languageCode, texts]));
  const defaultFirst = [...languages].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  return defaultFirst
    .filter((language) => language.active || saved.has(language.code))
    .map(({ code }) => {
      const texts = saved.get(code);
      return {
        languageCode: code,
        name: texts?.name ?? '',
        city: texts?.city ?? '',
        description: texts?.description ?? '',
      };
    });
}

/** The texts as the API stores them, without the languages left empty. */
function filledTexts(translations: ChurchTextsModel[]): ChurchTranslation[] {
  return translations
    .map((texts) => ({
      languageCode: texts.languageCode,
      name: textOrNull(texts.name),
      city: textOrNull(texts.city),
      description: textOrNull(texts.description),
    }))
    .filter(({ name, city, description }) => name || city || description);
}

/** The form's rules make sure that a meeting is complete before it is sent. */
function toMeeting({ meetingTypeId, weekday, startTime }: ChurchMeetingModel): ChurchMeeting {
  return { meetingTypeId, weekday: weekday as Weekday, startTime };
}

/** newConsent null: the contact and its consent stay as they are. */
function sameContact({ name, email, phone }: ChurchContact): ChurchContactRequest {
  return { name, email, phone, newConsent: null };
}

function textOrNull(text: string): string | null {
  return text.trim() || null;
}
