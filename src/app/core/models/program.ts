// TODO: review the architecture of this model (temporary, shaped during the site migration)
/** A part of a program with its own heading (e.g. TCS has Troops, Captains, Senior Stewards). */
export interface ProgramSection {
  title: string;
  paragraphs: string[];
}

/** One of the ministry's programs, shaped like the future API response. */
export interface Program {
  id: string;
  title: string;
  /** Logo in `public/`, with its size in pixels. */
  logo?: { src: string; width: number; height: number };
  paragraphs: string[];
  sections?: ProgramSection[];
  /** A titled list, e.g. the countries where GPC is present. */
  list?: { title: string; items: string[] };
  photo?: { src: string; alt: string };
  /** Where to learn more. External links (http) open in a new tab. */
  link?: { label: string; url: string };
}
