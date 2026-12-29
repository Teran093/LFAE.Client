import {
  DashboardEvent,
  EventPlace,
  EventRequest,
  EventTranslation,
} from '../../../core/models/dashboard-event';
import { RegistrationStatus } from '../../../core/models/event';
import { Language } from '../../../core/models/language';
import { formatCoordinates, parseCoordinates } from '../../../shared/utils/coordinates';

/** A language's texts as the form edits them: a text box holds "", never null. */
export interface EventTextsModel {
  languageCode: string;
  title: string;
  summary: string;
  description: string;
  city: string;
}

/** The event as the form edits it. */
export interface EventFormModel {
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  /** Which of the two places counts. The other one is kept, in case the person changes back. */
  where: 'church' | 'other';
  churchId: string;
  venue: string;
  countryCode: string;
  city: string;
  address: string;
  /** Latitude and longitude in one box, as Google Maps copies them. */
  coordinates: string;
  registration: RegistrationStatus;
  registrationUrl: string;
  translations: EventTextsModel[];
  slug: string;
}

/** What the form starts with: the event to edit, or nothing filled in for a new one. */
export function toFormModel(event: DashboardEvent | null, languages: Language[]): EventFormModel {
  const place = event?.place;
  const hasPosition = place && place.latitude !== null && place.longitude !== null;
  return {
    startDate: event?.startDate ?? '',
    endDate: event?.endDate ?? '',
    startTime: event?.startTime ?? '',
    endTime: event?.endTime ?? '',
    where: place ? 'other' : 'church',
    churchId: event?.churchId ?? '',
    venue: place?.venue ?? '',
    countryCode: place?.countryCode ?? '',
    city: place?.city ?? '',
    address: place?.address ?? '',
    coordinates: hasPosition ? formatCoordinates(place.latitude!, place.longitude!) : '',
    // Most events have registration
    registration: event?.registration ?? 'coming_soon',
    registrationUrl: event?.registrationUrl ?? '',
    translations: toTextsModel(event?.translations ?? [], languages),
    slug: event?.slug ?? '',
  };
}

/** What the API receives. Saving replaces the whole event: whatever is left out is deleted. */
export function toRequest(model: EventFormModel, version: number | null): EventRequest {
  const isAtChurch = model.where === 'church';
  return {
    slug: model.slug.trim(),
    startDate: model.startDate,
    // The first day again means a one-day event
    endDate: model.endDate === model.startDate ? null : model.endDate || null,
    startTime: model.startTime || null,
    endTime: model.endTime || null,
    churchId: isAtChurch ? model.churchId : null,
    place: isAtChurch ? null : toPlace(model),
    registration: model.registration,
    registrationUrl: model.registration === 'not_needed' ? null : textOrNull(model.registrationUrl),
    translations: filledTexts(model.translations, isAtChurch),
    version,
  };
}

function toPlace(model: EventFormModel): EventPlace {
  const position = parseCoordinates(model.coordinates);
  return {
    venue: textOrNull(model.venue),
    address: textOrNull(model.address),
    city: model.city.trim(),
    countryCode: model.countryCode,
    latitude: position?.latitude ?? null,
    longitude: position?.longitude ?? null,
  };
}

/**
 * One item per active language, the default first, plus the inactive ones that have texts: saving
 * replaces all of them, so one left out would be deleted.
 */
function toTextsModel(translations: EventTranslation[], languages: Language[]): EventTextsModel[] {
  const saved = new Map(translations.map((texts) => [texts.languageCode, texts]));
  const defaultFirst = [...languages].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  return defaultFirst
    .filter((language) => language.active || saved.has(language.code))
    .map(({ code }) => {
      const texts = saved.get(code);
      return {
        languageCode: code,
        title: texts?.title ?? '',
        summary: texts?.summary ?? '',
        description: texts?.description ?? '',
        city: texts?.city ?? '',
      };
    });
}

/** The texts as the API stores them, without the languages left empty. A church has its own city. */
function filledTexts(translations: EventTextsModel[], isAtChurch: boolean): EventTranslation[] {
  return translations
    .map((texts) => ({
      languageCode: texts.languageCode,
      title: textOrNull(texts.title),
      summary: textOrNull(texts.summary),
      description: textOrNull(texts.description),
      city: isAtChurch ? null : textOrNull(texts.city),
    }))
    .filter(({ title, summary, description, city }) => title || summary || description || city);
}

function textOrNull(text: string): string | null {
  return text.trim() || null;
}
