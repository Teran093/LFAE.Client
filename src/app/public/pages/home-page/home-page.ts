import { Component } from '@angular/core';
import { HomeHero } from './sections/home-hero/home-hero';
import { HomeMission } from './sections/home-mission/home-mission';

/** The home page. It only composes its sections; it is the reference page for the migration. */
@Component({
  imports: [HomeHero, HomeMission],
  selector: 'app-home-page',
  styleUrl: './home-page.css',
  templateUrl: './home-page.html',
})
export class HomePage {}
