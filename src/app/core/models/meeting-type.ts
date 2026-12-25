import { ChurchReference } from './country';

/** A meeting type in the catalog and in the church form (`GET /api/dashboard/meeting-types`). */
export interface MeetingTypeSummary {
  id: string;
  /** Its name in the default language. */
  name: string;
  /** Churches with a meeting of this type, those in the trash included: above 0 it can't be deleted. */
  churchCount: number;
}

/** A meeting type's name in one language. */
export interface MeetingTypeTranslation {
  /** ISO 639-1 code, e.g. "en", "pt". */
  languageCode: string;
  name: string;
}

/** One type with every name (`GET /api/dashboard/meeting-types/{id}`). */
export interface MeetingTypeDetail {
  id: string;
  /** The default language first. */
  translations: MeetingTypeTranslation[];
  /** Those in the trash included. */
  usedBy: ChurchReference[];
}

/** Body to add a type or change its names: all of them. The default language must have one. */
export interface MeetingTypeRequest {
  translations: MeetingTypeTranslation[];
}
