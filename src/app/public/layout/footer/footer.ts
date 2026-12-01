import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { CONTACT_EMAIL, FOOTER_COLUMNS, PARTNER_LINKS, SOCIAL_LINKS } from '../site-links';
import { isExternal } from '../../../shared/utils/link';

/** Site footer: who we are, contact, channels, link columns and the legal line. */
@Component({
  imports: [NgOptimizedImage, RouterLink, IconDirective],
  selector: 'app-footer',
  styleUrl: './footer.css',
  templateUrl: './footer.html',
})
export class Footer {
  protected readonly email = CONTACT_EMAIL;
  protected readonly socials = SOCIAL_LINKS;
  protected readonly columns = FOOTER_COLUMNS;
  protected readonly partners = PARTNER_LINKS;
  protected readonly isExternal = isExternal;
  protected readonly year = new Date().getFullYear();
}
