import { Service, signal } from '@angular/core';
import { GivingMethod } from '../models/giving-method';

// Copied exactly from the colleague's project (the old offers page). The treasurer still has to
// check the number, the IBAN and the Stripe link (MIGRATION.md, Texts to review).
// TODO: replace with the API (httpResource)
// TODO: i18n (titles, descriptions, labels)
const METHODS: GivingMethod[] = [
  {
    id: 'stripe',
    title: 'Card, Multibanco and more',
    description: 'Online payment through Stripe.',
    details: [],
    url: 'https://donate.stripe.com/8wM7vp3YEa8XaDC144',
    urlLabel: 'Make an offering online',
  },
  {
    id: 'mbway',
    title: 'MB WAY',
    description: 'Only in Portugal.',
    details: [
      { label: 'Beneficiary', value: 'LFAE' },
      { label: 'Number', value: '+351 912 575 548', copyLabel: 'Copy number' },
    ],
  },
  {
    id: 'bank-transfer',
    title: 'Bank transfer (SEPA)',
    details: [
      { label: 'Beneficiary', value: 'LFAE' },
      { label: 'IBAN', value: 'PT50 0045 8700 4040 4735 3284 8', copyLabel: 'Copy IBAN' },
    ],
  },
];

// TODO: review the architecture of this service (temporary, built during the site migration)
/** The ways to make an offering to the ministry. */
@Service()
export class GivingService {
  public readonly methods = signal(METHODS).asReadonly();
}
