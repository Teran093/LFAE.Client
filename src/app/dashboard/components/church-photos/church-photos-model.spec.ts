import { CENTRED } from '../../../shared/utils/photo-framing';
import { hasSamePhotos, hasSameTexts, PhotoDraft, rebasePhotos } from './church-photos-model';

function photo(id: string, altText = id, file: Blob | null = null): PhotoDraft {
  const translations = [{ languageCode: 'en', altText, caption: null }];
  return { id, url: id, width: null, height: null, framing: CENTRED, translations, file };
}

const [A, B, C] = [photo('a'), photo('b'), photo('c')];
const NEW = photo('new-1', 'Dancing', new Blob(['webp']));

describe('hasSameTexts', () => {
  it('ignores the order of the languages', () => {
    const en = { languageCode: 'en', altText: 'Singing', caption: null };
    const es = { languageCode: 'es', altText: 'Cantando', caption: null };
    const photoWith = (translations: PhotoDraft['translations']) => ({ ...A, translations });
    expect(hasSameTexts(photoWith([en, es]), photoWith([es, en]))).toBe(true);
    expect(hasSameTexts(photoWith([en, es]), photoWith([en]))).toBe(false);
    expect(hasSameTexts(photoWith([en]), photoWith([{ ...en, caption: 'Sunday' }]))).toBe(false);
  });
});

describe('hasSamePhotos', () => {
  const saved = { cover: A, gallery: [B, C] };

  it.each([
    ['nothing', { cover: { ...A }, gallery: [B, C] }, true],
    ['the order', { cover: A, gallery: [C, B] }, false],
    ['a text', { cover: A, gallery: [photo('b', 'Other'), C] }, false],
    ['the framing', { cover: { ...A, framing: { ...CENTRED, zoom: 2 } }, gallery: [B, C] }, false],
    ['the cover', { cover: null, gallery: [B, C] }, false],
    ['a new photo', { cover: A, gallery: [B, C, NEW] }, false],
  ])('notices a change in %s', (_, draft, same) => {
    expect(hasSamePhotos(draft, saved)).toBe(same);
  });
});

describe('rebasePhotos', () => {
  const before = { cover: A, gallery: [B, C] };
  const D = photo('d');

  it('keeps the order, the texts and the new photos of the person', () => {
    const edited = photo('b', 'Edited');
    const draft = { cover: A, gallery: [C, NEW, edited] };
    expect(rebasePhotos(draft, before, before)).toEqual(draft);
  });

  it('adds at the end what someone else added, and drops what they deleted', () => {
    const draft = { cover: A, gallery: [NEW, C, B] };
    const now = { cover: A, gallery: [B, D] };
    expect(rebasePhotos(draft, before, now).gallery).toEqual([NEW, B, D]);
  });

  it('does not bring back a photo the person deleted', () => {
    const draft = { cover: null, gallery: [C] };
    expect(rebasePhotos(draft, before, before)).toEqual(draft);
  });

  it("takes someone else's cover, unless the person chose a new one", () => {
    const now = { cover: D, gallery: [B, C] };
    expect(rebasePhotos(before, before, now).cover).toBe(D);
    expect(rebasePhotos({ ...before, cover: NEW }, before, now).cover).toBe(NEW);
    expect(rebasePhotos(before, before, { ...now, cover: null }).cover).toBeNull();
  });
});
