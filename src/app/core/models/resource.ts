// TODO: review the architecture of this model (temporary, shaped during the site migration)
/** Group a resource belongs to on the Resources page. */
export type ResourceCategory = 'utilities' | 'music' | 'tools' | 'conferences';

/** A folder of downloadable material (Google Drive), shaped like the future API response. */
export interface Resource {
  id: string;
  /** Title as published on the old site. */
  title: string;
  category: ResourceCategory;
  /** One sentence about what the folder holds. */
  description?: string;
  url: string;
}
