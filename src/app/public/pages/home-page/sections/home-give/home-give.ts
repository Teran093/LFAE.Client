import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ButtonLink } from '../../../../../shared/components/button-link/button-link';

/** Closing call to support the ministry with an offering. */
@Component({
  imports: [NgOptimizedImage, ButtonLink],
  selector: 'app-home-give',
  styleUrl: './home-give.css',
  templateUrl: './home-give.html',
})
export class HomeGive {}
