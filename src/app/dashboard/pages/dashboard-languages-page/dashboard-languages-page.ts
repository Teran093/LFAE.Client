import { Component } from '@angular/core';
import { CountriesSection } from '../../components/countries-section/countries-section';
import { LanguagesSection } from '../../components/languages-section/languages-section';

/** The website's languages (which are active, which is the default) and its countries. */
@Component({
  imports: [CountriesSection, LanguagesSection],
  selector: 'app-dashboard-languages-page',
  templateUrl: './dashboard-languages-page.html',
})
export class DashboardLanguagesPage {}
