import { Routes } from '@angular/router';
import { PublicLayout } from './layout/public-layout/public-layout';

export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      {
        path: '',
        loadComponent: () => import('../public/pages/home-page/home-page').then((m) => m.HomePage),
        title: 'Life for All Europe',
      },
      // Main Pages
      {
        path: 'events',
        loadComponent: () =>
          import('../public/pages/events-page/events-page').then((m) => m.EventsPage),
        title: 'Events | Life for All Europe',
      },
      {
        path: 'events/:id',
        loadComponent: () =>
          import('../public/pages/event-detail-page/event-detail-page').then(
            (m) => m.EventDetailPage,
          ),
        // Replaced by the event's name once it loads
        title: 'Event | Life for All Europe',
      },
      {
        path: 'churches',
        loadComponent: () =>
          import('../public/pages/churches-page/churches-page').then((m) => m.ChurchesPage),
        title: 'Churches | Life for All Europe',
      },
      {
        path: 'churches/:id',
        loadComponent: () =>
          import('../public/pages/church-detail-page/church-detail-page').then(
            (m) => m.ChurchDetailPage,
          ),
        // Replaced by the church's name once it loads
        title: 'Church | Life for All Europe',
      },
      {
        path: 'ceape',
        loadComponent: () =>
          import('../public/pages/ceape-page/ceape-page').then((m) => m.CeapePage),
        title: 'CEAPE | Life for All Europe',
      },
      {
        path: 'about',
        loadComponent: () =>
          import('../public/pages/about-us-page/about-us-page').then((m) => m.AboutUsPage),
        title: 'About us | Life for All Europe',
      },
      {
        path: 'about/beliefs',
        loadComponent: () =>
          import('../public/pages/beliefs-page/beliefs-page').then((m) => m.BeliefsPage),
        title: 'Statement of faith | Life for All Europe',
      },
      {
        path: 'photo-gallery',
        loadComponent: () =>
          import('../public/pages/photo-gallery-page/photo-gallery-page').then(
            (m) => m.PhotoGalleryPage,
          ),
        title: 'Photo gallery | Life for All Europe',
      },
      {
        path: 'contact-us',
        loadComponent: () =>
          import('../public/pages/contact-page/contact-page').then((m) => m.ContactPage),
        title: 'Contact us | Life for All Europe',
      },
      {
        path: 'offerings',
        loadComponent: () =>
          import('../public/pages/offerings-page/offerings-page').then((m) => m.OfferingsPage),
        title: 'Offerings | Life for All Europe',
      },
      {
        path: 'privacy',
        loadComponent: () =>
          import('../public/pages/privacy-page/privacy-page').then((m) => m.PrivacyPage),
        title: 'Privacy policy | Life for All Europe',
      },
      {
        path: 'terms',
        loadComponent: () =>
          import('../public/pages/terms-page/terms-page').then((m) => m.TermsPage),
        title: 'Terms of service | Life for All Europe',
      },
      {
        path: 'programs',
        loadComponent: () =>
          import('../public/pages/programs-page/programs-page').then((m) => m.ProgramsPage),
        title: 'Programs | Life for All Europe',
      },
      {
        path: 'resources',
        loadComponent: () =>
          import('../public/pages/resources-page/resources-page').then((m) => m.ResourcesPage),
        title: 'Resources | Life for All Europe',
      },
      // Must stay last: it matches every URL that no route above matched
      {
        path: '**',
        loadComponent: () =>
          import('../public/pages/not-found-page/not-found-page').then((m) => m.NotFoundPage),
        title: 'Page not found | Life for All Europe',
      },
    ],
  },
];
