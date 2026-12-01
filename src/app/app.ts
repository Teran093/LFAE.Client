import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Root component: only hosts the router, which loads the public site or the dashboard. */
@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('LFAE.Client');
}
