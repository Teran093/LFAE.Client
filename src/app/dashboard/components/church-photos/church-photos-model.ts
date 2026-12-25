import {
  ChurchPhotoSet,
  DashboardImage,
  ImageTranslation,
} from '../../../core/models/dashboard-church';

/** A photo as the page holds it until the church is saved. */
export interface PhotoDraft {
  /** The API's id, or one made up here for a photo not uploaded yet. */
  id: string;
  /** Its address on the website, or a temporary one of this tab. */
  url: string;
  width: number | null;
  height: number | null;
  /** The default language comes first. */
  translations: ImageTranslation[];
  /** The photo to upload; null once the API has it. */
  file: Blob | null;
}

/** The cover and the gallery, in the order on the screen. */
export interface PhotoDraftSet {
  cover: PhotoDraft | null;
  gallery: PhotoDraft[];
}

/** The photos as the API has them. */
export function toDraftSet(photos: ChurchPhotoSet | null): PhotoDraftSet {
  return {
    cover: photos?.cover ? toDraft(photos.cover) : null,
    gallery: (photos?.gallery ?? []).map(toDraft),
  };
}

export function toDraft({ id, url, width, height, translations }: DashboardImage): PhotoDraft {
  return { id, url, width, height, translations, file: null };
}

/** The photo with this id, wherever it is. */
export function findPhoto({ cover, gallery }: PhotoDraftSet, id: string): PhotoDraft | undefined {
  return cover?.id === id ? cover : gallery.find((photo) => photo.id === id);
}

/** Whether both photos say the same, whatever the order of their languages. */
export function hasSameTexts(a: PhotoDraft, b: PhotoDraft): boolean {
  return (
    a.translations.length === b.translations.length &&
    a.translations.every(({ languageCode, altText, caption }) =>
      b.translations.some(
        (other) =>
          other.languageCode === languageCode &&
          other.altText === altText &&
          other.caption === caption,
      ),
    )
  );
}

/** Whether saving would change nothing: the same photos, in the same order and with the same texts. */
export function hasSamePhotos(a: PhotoDraftSet, b: PhotoDraftSet): boolean {
  const isSame = (one: PhotoDraft | null, other: PhotoDraft | null) =>
    one && other ? one.id === other.id && hasSameTexts(one, other) : one === other;
  return (
    isSame(a.cover, b.cover) &&
    a.gallery.length === b.gallery.length &&
    a.gallery.every((photo, index) => isSame(photo, b.gallery[index]))
  );
}

/**
 * The person's changes on top of the photos someone else changed meanwhile. `before` is what the API
 * had when the person started, and `now` what it has.
 */
export function rebasePhotos(
  draft: PhotoDraftSet,
  before: PhotoDraftSet,
  now: PhotoDraftSet,
): PhotoDraftSet {
  const kept = draft.gallery.filter((photo) => photo.file || findPhoto(now, photo.id));
  // Not in the draft but in `before`: the person deleted it, so it isn't one of theirs
  const theirs = now.gallery.filter((photo) => !findPhoto(before, photo.id));
  const isCoverMine = draft.cover?.file || before.cover?.id === now.cover?.id;
  return { cover: isCoverMine ? draft.cover : now.cover, gallery: [...kept, ...theirs] };
}
