import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Public pages that are mostly static and can be prerendered
  { path: 'about', renderMode: RenderMode.Prerender },
  { path: 'about/beliefs', renderMode: RenderMode.Prerender },
  { path: 'offerings', renderMode: RenderMode.Prerender },
  { path: 'contact-us', renderMode: RenderMode.Prerender },
  { path: 'privacy', renderMode: RenderMode.Prerender },
  { path: 'terms', renderMode: RenderMode.Prerender },
  { path: 'ceape', renderMode: RenderMode.Prerender },
  { path: 'programs', renderMode: RenderMode.Prerender },
  { path: 'photo-gallery', renderMode: RenderMode.Prerender },
  { path: 'kingdom-investors', renderMode: RenderMode.Prerender },

  // Public pages whose content comes from the API and changes frequently
  // Home shows the upcoming events, which a prerendered page would freeze at build time
  { path: '', renderMode: RenderMode.Server },
  { path: 'events', renderMode: RenderMode.Server },
  { path: 'events/:id', renderMode: RenderMode.Server },
  { path: 'churches', renderMode: RenderMode.Server },
  { path: 'churches/:id', renderMode: RenderMode.Server },
  { path: 'resources', renderMode: RenderMode.Server },

  // Private pages that require authentication and are mostly dynamic
  { path: 'dashboard/**', renderMode: RenderMode.Client },

  // Any other route (includes the 404)
  { path: '**', renderMode: RenderMode.Server },
];
