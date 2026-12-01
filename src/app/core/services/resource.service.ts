import { Service, signal } from '@angular/core';
import { Resource } from '../models/resource';

const DRIVE = 'https://drive.google.com/drive/folders';

// Titles as published on the old site; descriptions translated from the colleague's project.
// TODO: replace with the API (httpResource)
// TODO: i18n (titles and descriptions)
const RESOURCES: Resource[] = [
  {
    id: 'visual-identity',
    title: 'LFAE Visual Identity',
    category: 'utilities',
    description: 'Logos and visual identity materials of Life for All Europe.',
    url: `${DRIVE}/1fm5QTZPWMV5PvDTIJEfTAUZPEMXe6h9r?usp=drive_link`,
  },
  {
    id: 'war-cries',
    title: 'War Screams',
    category: 'utilities',
    description: 'Spiritual war cries to use in meetings.',
    url: `${DRIVE}/1HFslWtzgLRHGx6-CoZcf8Z77XHKlhmBe?usp=drive_link`,
  },
  {
    id: 'investors',
    title: 'Investors',
    category: 'utilities',
    url: `${DRIVE}/1Y7NFWScMO4j3PLHeIPpx_ACWNB40KoYn?usp=drive_link`,
  },
  {
    id: 'hymns-and-lyrics',
    title: 'Hymns and Lyrics',
    category: 'music',
    description: 'Hymns and their lyrics.',
    url: `${DRIVE}/1cnYFsXP4rSJZOo5Mz9vLhFweQ9h2jCFS`,
  },
  {
    id: 'holyrics-files',
    title: 'Holyrics Files',
    category: 'music',
    description: 'Files to project lyrics with the Holyrics program.',
    url: `${DRIVE}/1S5HD7RXpoXYyuI6PTSxLsu2-oEtUO5yO`,
  },
  {
    id: 'ceape',
    title: 'CEAPE',
    category: 'tools',
    description: 'Materials from the missionary training center.',
    url: `${DRIVE}/1rcJC-4G7dqSFuE5WLB-FfHL-aKhX0-yi?usp=drive_link`,
  },
  {
    id: 'teenage-house',
    title: 'Teenage House',
    category: 'tools',
    description: 'Materials from the program for teenagers.',
    url: `${DRIVE}/1LgPvVf1RfeX77ParL2i5WtTvctoQ4Aa7?usp=drive_link`,
  },
  {
    id: 'connected-woman',
    title: 'Connected Woman',
    category: 'tools',
    description: 'Materials from the program for women.',
    url: `${DRIVE}/14_x5Hm2PurMXYwMUE48cX0d6BoTdsvxP?usp=drive_link`,
  },
  {
    id: 'work-center',
    title: 'Work Center',
    category: 'tools',
    description: 'Materials from CODE in Torres Vedras.',
    url: `${DRIVE}/13rEq7ULXjjeb3RHu7SjFLyaROVMAJXhe?usp=drive_link`,
  },
  {
    // Published as "2025 – Genesis" by mistake; corrected by the colleague (MIGRATION.md)
    id: 'european-conference-2026-exodo',
    title: 'European Conference 2026 – Exodo',
    category: 'conferences',
    description: 'Materials from the conference.',
    url: `${DRIVE}/12EPiMLrkFw5lPLqCEQoFcywaye4SSipc`,
  },
  {
    id: 'european-conference-2025-genesis',
    title: 'European Conference 2025 – Genesis',
    category: 'conferences',
    description: 'Materials from the conference.',
    url: `${DRIVE}/1O3lCIgcixXRK_WSqUud4bznUt91wDer8`,
  },
  {
    id: 'troops-and-captains-2025-buscadores',
    title: 'Troops and Captains 2025 – Buscadores',
    category: 'conferences',
    description: 'Materials from the youth gathering.',
    url: `${DRIVE}/1W75AiCEf09jugafxbGab9pTVc47_FMT8?usp=drive_link`,
  },
  {
    id: 'european-conference-2025-galatas',
    title: 'European Conference 2025 – Galatas',
    category: 'conferences',
    description: 'Materials from the conference.',
    url: `${DRIVE}/1V12ysdj7Se7B20wLP3YjRWNd8I1OCgxD?usp=drive_link`,
  },
  {
    id: 'troops-and-captains-2024-conduzidos',
    title: 'Troops and Captains 2024 – Conduzidos',
    category: 'conferences',
    description: 'Materials from the youth gathering.',
    url: `${DRIVE}/1qLBv5fot-8-S0Qrcc5GrzDHBYMSdZNT-?usp=drive_link`,
  },
];

// TODO: review the architecture of this service (temporary, built during the site migration)
/** Downloadable material for the churches (Google Drive folders). */
@Service()
export class ResourceService {
  public readonly all = signal(RESOURCES).asReadonly();
}
