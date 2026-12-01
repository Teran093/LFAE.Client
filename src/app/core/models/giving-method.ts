// TODO: review the architecture of this model (temporary, shaped during the site migration)
/** A labelled value shown with a way of giving, e.g. the IBAN. */
export interface GivingDetail {
  label: string;
  value: string;
  /** Shows a copy button, with this label (e.g. "Copy IBAN"). */
  copyLabel?: string;
}

/** A way to make an offering, shaped like the future API response. */
export interface GivingMethod {
  id: string;
  title: string;
  description?: string;
  details: GivingDetail[];
  /** Online payment page, opened in a new tab. */
  url?: string;
  /** Label of the link to `url`. */
  urlLabel?: string;
}
