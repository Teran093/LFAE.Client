import { Service, signal } from '@angular/core';
import { Church } from '../models/church';

const MAPS = '/images/churches/maps';

// Copied from the colleague's project (MIGRATION.md), in his order: Spain, Portugal, Germany;
// Italy and three Spanish churches added later by him.
// TODO: replace with the API (httpResource)
// TODO: i18n (names, cities, countries, descriptions, alt texts)
const CHURCHES: Church[] = [
  {
    id: 'madrid',
    name: 'Church in Madrid',
    city: 'Madrid',
    country: 'Spain',
    address: 'Calle de los Algodonales 40, Madrid',
    services: [{ day: 'sunday', time: '11:00' }],
    coordinates: { lat: 40.461296, lng: -3.702508 },
    streetMap: `${MAPS}/madrid.webp`,
  },
  {
    id: 'barcelona',
    name: 'Church in Barcelona',
    city: 'Barcelona',
    country: 'Spain',
    address: 'Carrer de Nàpols, 337, Barcelona',
    services: [{ day: 'sunday', time: '10:00' }],
    coordinates: { lat: 41.404924, lng: 2.1666154 },
    streetMap: `${MAPS}/barcelona.webp`,
  },
  {
    id: 'valencia',
    name: 'Church in Valencia',
    city: 'Valencia',
    country: 'Spain',
    address: 'C. Lepanto, 9, Xirivella (Valencia)',
    services: [{ day: 'sunday', time: '11:00' }],
    coordinates: { lat: 39.4645956, lng: -0.4362604 },
    streetMap: `${MAPS}/valencia.webp`,
  },
  // Added by the colleague (30 Nov 2026) without an address: visitors ask for it through
  // Contact us. The coordinates are the city centres, only for the overview map's dot.
  {
    id: 'gijon',
    name: 'Church in Gijón',
    city: 'Gijón',
    country: 'Spain',
    services: [{ day: 'sunday', time: '10:00' }],
    coordinates: { lat: 43.5322, lng: -5.6611 },
  },
  {
    id: 'solares',
    name: 'Church in Solares',
    city: 'Solares',
    country: 'Spain',
    services: [{ day: 'sunday', time: '10:00' }],
    coordinates: { lat: 43.3857, lng: -3.7375 },
  },
  {
    id: 'castro-urdiales',
    name: 'Church in Castro Urdiales',
    city: 'Castro Urdiales',
    country: 'Spain',
    services: [{ day: 'sunday', time: '10:00' }],
    coordinates: { lat: 43.3846, lng: -3.2153 },
  },
  {
    id: 'lisbon',
    name: 'Church in Lisbon',
    city: 'Lisbon',
    country: 'Portugal',
    address: 'Rua Cruz da Carreira, 4B, 1150-119 Lisboa',
    services: [{ day: 'sunday', time: '10:00' }],
    coordinates: { lat: 38.724395, lng: -9.140555 },
    streetMap: `${MAPS}/lisbon.webp`,
  },
  {
    id: 'porto',
    name: 'Church in Porto',
    city: 'Porto',
    country: 'Portugal',
    address: 'Rua Antero de Quental 1046, Porto',
    services: [{ day: 'sunday', time: '10:00' }],
    coordinates: { lat: 41.167453, lng: -8.610805 },
    streetMap: `${MAPS}/porto.webp`,
  },
  {
    id: 'braga',
    name: 'Church in Braga',
    city: 'Braga',
    country: 'Portugal',
    address: 'Calçada de Santa Tecla, 29, São Victor, Braga',
    services: [{ day: 'sunday', time: '10:00' }],
    coordinates: { lat: 41.5464, lng: -8.4087 },
    streetMap: `${MAPS}/braga.webp`,
  },
  {
    id: 'aveiro',
    name: 'Church in Aveiro',
    city: 'Aveiro',
    country: 'Portugal',
    address: 'Rua de Sá, 62, Aveiro',
    services: [{ day: 'sunday', time: '10:00' }],
    coordinates: { lat: 40.6461937, lng: -8.6443763 },
    streetMap: `${MAPS}/aveiro.webp`,
  },
  {
    id: 'torres-vedras',
    name: 'CODE – Torres Vedras',
    city: 'Torres Vedras',
    country: 'Portugal',
    address: 'Rua Simão 20, 2560-044 A dos Cunhados, Torres Vedras',
    services: [{ day: 'sunday', time: '10:30' }],
    coordinates: { lat: 39.13016, lng: -9.319465 },
    description: [
      'CODE (Centro da Obra de Deus na Europa) is also the home of CEAPE, our missionary training centre.',
    ],
    image: '/images/churches/torres-vedras.webp',
    imageAlt: 'The CODE building in Torres Vedras, with a wide flight of steps at the entrance.',
    streetMap: `${MAPS}/torres-vedras.webp`,
  },
  {
    id: 'kleinglattbach',
    name: 'Church in Kleinglattbach',
    city: 'Kleinglattbach',
    country: 'Germany',
    address: 'Adenauerstraße 16, 71665 Kleinglattbach',
    services: [{ day: 'sunday', time: '10:15' }],
    coordinates: { lat: 48.953545, lng: 8.983454 },
    streetMap: `${MAPS}/kleinglattbach.webp`,
  },
  // Added by the colleague (30 Nov 2026), like the three above
  {
    id: 'modena',
    name: 'Church in Modena',
    city: 'Modena',
    country: 'Italy',
    services: [{ day: 'sunday', time: '10:00' }],
    coordinates: { lat: 44.6471, lng: 10.9252 },
  },
  {
    id: 'milan',
    name: 'Church in Milan',
    city: 'Milan',
    country: 'Italy',
    services: [{ day: 'sunday', time: '10:00' }],
    coordinates: { lat: 45.4642, lng: 9.19 },
  },
  {
    id: 'rome',
    name: 'Church in Rome',
    city: 'Rome',
    country: 'Italy',
    services: [{ day: 'sunday', time: '10:00' }],
    coordinates: { lat: 41.9028, lng: 12.4964 },
  },
];

// TODO: review the architecture of this service (temporary, built during the site migration)
/** The ministry's churches. The churches pages and the event pages read them from here. */
@Service()
export class ChurchService {
  public readonly all = signal(CHURCHES).asReadonly();

  /** A church by its id; unknown ids give `undefined` (a 404). */
  public find(id: string): Church | undefined {
    return this.all().find((church) => church.id === id);
  }
}
