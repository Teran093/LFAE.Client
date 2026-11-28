import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ButtonLink } from '../../../../../shared/components/button-link/button-link';

/** The ministry's training and tools: Immersion (featured, external) and CEAPE. */
@Component({
  imports: [NgOptimizedImage, ButtonLink],
  selector: 'app-home-programs',
  styleUrl: './home-programs.css',
  templateUrl: './home-programs.html',
})
export class HomePrograms {
  protected readonly immersionUrl =
    'https://oquetemosvistoeouvido.com.br/category/imersao/imersao-ingles/';
}
