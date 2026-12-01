import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TextLink } from '../../../shared/components/text-link/text-link';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { CONTACT_EMAIL, SOCIAL_LINKS } from '../../layout/site-links';
import { ContactForm } from './sections/contact-form/contact-form';

/** The contact form, the general email and the channels. */
@Component({
  imports: [PageHeader, ContactForm, IconDirective, RouterLink, TextLink],
  selector: 'app-contact-page',
  styleUrl: './contact-page.css',
  templateUrl: './contact-page.html',
})
export class ContactPage {
  protected readonly email = CONTACT_EMAIL;
  protected readonly channels = SOCIAL_LINKS;
}
