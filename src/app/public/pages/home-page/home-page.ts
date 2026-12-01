import { Component } from '@angular/core';
import { HomeEvents } from './sections/home-events/home-events';
import { HomeGive } from './sections/home-give/home-give';
import { HomeHero } from './sections/home-hero/home-hero';
import { HomeJoin } from './sections/home-join/home-join';
import { HomeMission } from './sections/home-mission/home-mission';
import { HomePrograms } from './sections/home-programs/home-programs';
import { HomeResources } from './sections/home-resources/home-resources';
import { HomeVision } from './sections/home-vision/home-vision';

/** The home page. It only composes its sections; it is the reference page for the migration. */
@Component({
  imports: [
    HomeHero,
    HomeMission,
    HomeVision,
    HomeEvents,
    HomeJoin,
    HomePrograms,
    HomeResources,
    HomeGive,
  ],
  selector: 'app-home-page',
  styleUrl: './home-page.css',
  templateUrl: './home-page.html',
})
export class HomePage {}
