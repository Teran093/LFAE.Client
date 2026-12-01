// TODO: review the architecture of this model (temporary, shaped during the site migration)
/** A conference's photo folder on the ministry's Google Drive, shaped like the future API response. */
export interface PhotoAlbum {
  id: string;
  /** The Drive folder's name. */
  title: string;
  url: string;
  /** The conference's banner from the old site. Albums without one show the crown. */
  image?: string;
}
