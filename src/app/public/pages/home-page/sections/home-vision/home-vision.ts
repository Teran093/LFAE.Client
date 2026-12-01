import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';

/** The ministry's vision and values, next to a photo of young people reading together. */
@Component({
  imports: [NgOptimizedImage],
  selector: 'app-home-vision',
  styleUrl: './home-vision.css',
  templateUrl: './home-vision.html',
})
export class HomeVision {}
