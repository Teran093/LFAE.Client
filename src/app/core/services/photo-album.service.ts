import { Service, signal } from '@angular/core';
import { PhotoAlbum } from '../models/photo-album';

const DRIVE = 'https://drive.google.com/drive/folders';

// Titles are the Drive folders' names; banners from the old site's photo gallery. Newest first.
// TODO: replace with the API (httpResource)
// TODO: i18n (titles)
const ALBUMS: PhotoAlbum[] = [
  {
    id: 'captains-troops-2026',
    title: 'Captains & Troops 2026',
    url: `${DRIVE}/1DbzGZiBn_KmsH87JIwarZ9uS1sW9sMW8?usp=sharing`,
    image: '/images/photos/captains-troops-2026.webp',
  },
  {
    id: 'european-conference-2026',
    title: 'European Conference 2026',
    url: `${DRIVE}/1lfFwf285p7pXh-raBYDkIJiSIPIWF7LQ?usp=sharing`,
    image: '/images/photos/european-conference-2026.webp',
  },
  {
    id: 'captains-troops-2025',
    title: 'Captains & Troops 2025',
    url: `${DRIVE}/1RTqFVO8_b49ptYZd-lQTU36Wfzfn3-6g?usp=sharing`,
    image: '/images/photos/captains-troops-2025.webp',
  },
  {
    id: 'connected-women-2025',
    title: 'Connected Women 2025',
    url: `${DRIVE}/1VVJEIVRU0zJeWg8UeSFwQARx-iPJHPHD?usp=sharing`,
    image: '/images/photos/connected-women-2025.webp',
  },
  {
    id: 'captains-troops-2024',
    title: 'Captains & Troops 2024',
    url: `${DRIVE}/1wCko6efZmP1MTEgwI12RsZq43g_8O6bI?usp=sharing`,
    image: '/images/photos/captains-troops-2024.webp',
  },
  {
    id: 'connected-women-2024',
    title: 'Connected Women 2024',
    url: `${DRIVE}/1jcJzuBtvF-T0Mg0QC_vQiNEkO07i8mSu?usp=sharing`,
    image: '/images/photos/connected-women-2024.webp',
  },
  {
    // The old site had no banner for it
    id: 'european-conference-2024',
    title: 'European Conference 2024',
    url: `${DRIVE}/1cOTcli5cFsQ-L5BrFHMQtpzrIf5yfVaD?usp=sharing`,
  },
];

// TODO: review the architecture of this service (temporary, built during the site migration)
/** The conferences' photo albums, each a Google Drive folder. */
@Service()
export class PhotoAlbumService {
  public readonly albums = signal<PhotoAlbum[]>(ALBUMS).asReadonly();
}
