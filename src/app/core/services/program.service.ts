import { Service, signal } from '@angular/core';
import { Program } from '../models/program';
import { IMMERSION_URL } from '../../public/layout/site-links';

const LOGOS = '/images/programs';

/*
 * Texts copied exactly from the English page of the Instituto Vida Para Todos
 * (https://www.institutovidaparatodos.org.br/en), in its order: never rewrite them
 * (MIGRATION.md, Programs). Logos from the same site. Immersion isn't on that site.
 */
// TODO: replace with the API (httpResource)
// TODO: i18n (IVPT publishes the same texts in other languages)
const PROGRAMS: Program[] = [
  {
    id: 'ivpt',
    title: 'IVPT',
    logo: { src: `${LOGOS}/ivpt.webp`, width: 286, height: 65 },
    paragraphs: [
      'Beyond its evangelistic function, IVPT plays a legal and administrative role within the work, or the various fronts of work that you will learn about below.',
      'To fully accomplish its mission, IVPT cooperates with all available ministries: Colporting, ACO (Advanced Colporting Outpost), GPC (Gospel Perfecting Center), Missions Abroad, BookExpo, TCS (Troops, Captains, and Senior Stewards), PO Kids (Producing Overcomers Kids), Care Networks and Shepherding Team, Árvore da Vida Publishing House, Kingdom Investors, an Árvore da Vida Retreat Center (EAV), working in oneness to ensure that the gospel of the kingdom is spread throughout the earth, so that our Lord may return sooner.',
    ],
  },
  {
    id: 'missions-abroad',
    title: 'Missions Abroad',
    logo: { src: `${LOGOS}/missions-abroad.webp`, width: 479, height: 480 },
    paragraphs: [
      'The Missions Abroad Project began in the 2000s when God’s servant, Dong Yu Lan, upon receiving the revelation about the Male Child of Revelation 12, clearly felt that the gospel of the kingdom needed to reach the African continent and, subsequently, Europe and North America.',
      'Over the past 25 years, more than 100 missionaries have been sent to every continent to preach the gospel of the kingdom throughout the inhabited world, hastening our Lord’s return one day sooner (Matt. 24:14).',
      'Our missionaries are young people trained at GPC. Those who receive God’s calling to serve in other countries are sent to our established bases, equipped with all necessary infrastructure, in over 30 countries. There, they work from city to city, country to country, bringing the seed of life to people’s hearts through healthy spiritual literature.',
    ],
  },
  {
    id: 'gpc',
    title: 'GPC (Gospel Perfecting Center)',
    logo: { src: `${LOGOS}/gpc.webp`, width: 470, height: 480 },
    paragraphs: [
      'The GPC (Gospel Perfecting Center) was established in 1998 at the initiative of Brother Dong Yu Lan. Its purpose is to train and equip workers for the Lord’s work. It arose in response to the urgent need expressed by Jesus in Matthew 9:37-38: “Then He said to His disciples, “The harvest truly is plentiful, but the laborers are few.”',
      "The mission of GPC aligns with the biblical vision of Matthew 24:14: 'And this gospel of the kingdom will be preached in all the world as a witness to all the nations, and then the end will come.' The center thus exists to produce disciples committed to propagating the gospel of the kingdom, preparing them spiritually to fulfill Jesus’ Great Commission (Matt. 28:19-20).",
      'At GPC, participants are perfected daily through the study of the prophetic Word, which serves as light and direction for Christian living, resulting in profound life transformation. This equips missionaries to serve with excellence, faithfulness, and commitment to God’s mission. The center values the development of a simple, humble, and reverent heart toward God’s Word, as written in Isaiah 66:2: “But on this one will I look: On him who is poor and of a contrite spirit, And who trembles at My word.”',
    ],
    // The labels of the map on the IVPT page (its oceans left out), as published
    list: {
      title: 'Where GPC Is Present',
      items: [
        'SOUTH KOREA',
        'JAPAN',
        'CHILE',
        'BOLIVIA',
        'PERU',
        'ECUADOR',
        'COLOMBIA',
        'PORTUGAL',
        'CAMEROON',
        'REPUBLIC OF THE CONGO',
        'UGANDA',
        'KENYA',
        'TANZANIA',
        'ANGOLA',
        'MOZAMBIQUE',
        'MADAGASCAR',
        'SOUTH AFRICA',
        'BRAZIL',
        'UNITED STATES',
      ],
    },
    // TODO: i18n (alt, link label)
    photo: {
      src: '/images/home/program-ceape.webp',
      alt: 'Students in a training session at CEAPE',
    },
    link: { label: 'Learn about CEAPE', url: '/ceape' },
  },
  {
    id: 'colporting',
    title: 'Colporting',
    paragraphs: [
      'The word ‘colporteur’ originates from the French colporteur, meaning ‘to carry on the neck.’ This term refers to the method used by Peter Waldo (1140–1205), a merchant from Lyon and leader of the Waldensians. He began distributing the Scriptures after perceiving people’s spiritual needs. To do this, he crafted shoulder bags, worn under clothing, for vendors who carried handwritten portions of the Bible since the printing press had not yet been invented. Waldo understood that the Word needed to be accessible, available to all, not just a privileged minority, for the more he read and enjoyed it, the more the desire and burden to spread it grew within him.',
      'Thus, in 1990, Colporting—the propagation of the gospel of the kingdom through books—began in Brazil. In 2018, dynamic Colporting emerged through a response from young people who, moved by the power of the Spirit, made this tool far more effective, incorporating complete dependence on the Lord and prayer for people. Today, colporteurs, like the Waldensians of old, distribute books with God’s revelation, produced by Arvore da Vida Publishing House, approaching people with the question: “May I pray for you?” and sharing the gospel of the kingdom.',
    ],
  },
  {
    id: 'aco',
    title: 'ACO (Advanced Colporting Outpost)',
    logo: { src: `${LOGOS}/aco.webp`, width: 480, height: 479 },
    paragraphs: [
      'The ACO is a training center for colporteurs who are already serving as full-time missionaries. Its purpose is to improve their daily practices so they can reach more people. It is one of the Lord’s instruments!',
      'ACO began in 2017 when a small group of missionaries caring for Brother Dong Yu Lan received a prophetic word declaring that they were colporteurs. They believed this word, and the Lord confirmed it through signs, wonders, and miracles! They went to the streets and, in three days, reached over 500 people with prayers and the written word.',
      'Today, ACO is headquartered in São Paulo, with two additional units in Foz do Iguaçu and Bogotá.',
      'Since 2017, it is estimated that over 6,000 people have been perfected through this tool.',
    ],
  },
  {
    id: 'bookexpo',
    title: 'BookExpo: Bringing Culture, Education, and Reading to All of Brazil',
    logo: { src: `${LOGOS}/bookexpo.webp`, width: 480, height: 353 },
    paragraphs: [
      'BookExpo is a cultural, social, and educational project with a mission to encourage the habit of reading in an accessible and engaging way. Its primary tool is an itinerant truck equipped with a bookstore and library, traveling through Brazilian cities to promote culture, books, and activities that spark interest in reading.',
      'Created in 1991, initially with adapted buses, the project evolved into modern trucks. Currently, three units travel through the South, Northeast, and Southeast regions. In each city, the truck offers a library, bookstore, storytelling, theatrical performances, lectures, community actions, and school visits, providing daily access to all these activities.',
      'Conceived by Instituto Vida Para Todos, with support from Arvore da Vida Publishing House and GPC, BookExpo is a Christian project that believes in the transformative power of reading the Bible and spiritual books, acting as an agent of change through knowledge, faith, and inspiration, spreading its impact to every corner of Brazil.',
    ],
  },
  {
    id: 'tcs',
    title: 'TCS – Troops, Captains, and Senior Stewards',
    paragraphs: [
      'The acronym TCS stands for Troops, Captains, and Senior Stewards, representing the oneness of all age groups in the church life. Teenagers, young people, and adults—even those of advanced age—are in one accord, focused on a single purpose: to serve the Lord so that all are active and fully enjoy the resurrected church life. No one is left out; thus, inclusion is the first hallmark of this tool. All, directed by the Lord’s Word, live and serve with enthusiasm and excellence, giving their best for the building up of the Body of Christ.',
    ],
    sections: [
      {
        title: 'Troops',
        paragraphs: [
          'Troops are formed in the Houses of Teenagers: a voluntary Christian project that provides teenagers, according to their age group, the opportunity to cooperate with God’s work and, through the gospel, positively influence society. They are brought into a healthy environment of care, holiness, and growth, being perfected in human, social, and spiritual aspects.',
          'Through immersion in the prophetic Word and the practice of “May I pray for you?”, young people in this age group increasingly manifest love for God and His Word, visibly growing in spiritual life. The expectation is that, upon reaching young adulthood, after participating in the Gospel Perfecting Center (GPC), they can significantly cooperate with God’s work, including in missionary endeavors.',
          'While growing in Christ’s way, they also distribute books from Arvore da Vida Publishing House for free through the Loaves and Fishes Project. This project involves the free distribution of donated books to people reached by the teenagers’ gospel preaching.',
          'The simplicity, absence of preconceived notions, and, above all, wholehearted and reverent love for the Word have birthed in the church a driving force that impacts everyone. Teenagers ignite church meetings, infecting the saints with a simple joy. Thus, God continues to send them to us as drops of dew; their pure hearts renew the resurrected church life.',
        ],
      },
      {
        title: 'Captains',
        paragraphs: [
          'To channel the energy of the teenagers’ life (Troops), young people were also called to join this army as Captains. They unite with the Troops, guiding and learning from them. These young people span a broad age range, subject to modern world pressures regarding livelihood, relationships, and entertainment. Yet, they dedicate their reverent love to God’s Word, serving Him in all fronts of church activity: expansion missions, care for their city, family groups, meetings, and larger events.',
          'The House of Captains was founded after a word from Brother Pedro Dong about young people who follow the Word closely, like Timothy. Though very young, Timothy began to serve Paul, being very helpful to him by promptly putting the Word into practice with sensitivity to his speaking.',
          'Captains are in the transition phase between adolescence and adulthood, entering college or the workforce. Through this tool, they have the opportunity to better manage their time, with a primary focus on spiritual life, while still fulfilling their social obligations.',
          'The House of Captains is a living space for these young people, where they can dedicate more time to immersion in the prophetic Word, engage in Colporting to produce offerings for the Lord’s work, and be perfected in multiplication through the “Come and See” approach.',
        ],
      },
      {
        title: 'Senior Stewards',
        paragraphs: [
          'This ministry arose from Brother Pedro Dong’s concern to involve all the saints in the church in serving. With the growth of the House of Teenagers and, later, the House of Captains, a challenge was issued to mature believers —especially those over 55 years old—to engage in the current move, closely following the prophetic Word and serving with sensitivity to the needs, abilities, and characteristics of this age group.',
          'As in an army, Troops and Captains cannot advance without adequate logistical support: food, order, and care, essential needs for the functioning of the Houses of Teenagers and Captains. The activities allow the brothers and sisters in this age group to serve with peace, without losing the sense of belonging to something far greater and more important: the Lord’s work.',
        ],
      },
    ],
  },
  {
    id: 'po-kids',
    title: 'PO Kids (Producing Overcomers Kids)',
    logo: { src: `${LOGOS}/po-kids.webp`, width: 448, height: 480 },
    paragraphs: [
      'PO Kids, or the Producing Overcomers Kids project, aims to strengthen the children’s ministry in the churches by providing tools that help children to treasure God’s Word in their hearts, live it out in practice, and preach the gospel. The project strengthens the child’s identity as a child of God and a young soldier of the King, providing an environment where, with the help of various resources, they can internalize the Word daily and develop a missionary heart that longs for the Lord’s return. Thus, they become examples and light at home, at school, and wherever they are. To further strengthen weekly care for children, the Kids House was also created.',
      'The Kids House, similar to the House of Teenagers and House of Captains, seeks to train children to cooperate with God’s work and become teenagers who positively influence society. Through the practice of PO Kids, the number of children engaged with God’s Word has grown significantly. The project also contributes to character and social development, as, after the necessary preparation, it can shepherd children in vulnerable situations and assist in their educational formation.',
    ],
  },
  {
    id: 'care-networks',
    title: 'Care Networks and Shepherding Team',
    logo: { src: `${LOGOS}/care-networks.webp`, width: 390, height: 407 },
    paragraphs: [
      'The Spirit’s intense work, through missionaries preaching the gospel on the streets, has reached many people who expressed an interest in knowing more about God and His work. This necessitated creating a ministry in the churches to provide support and love to those reached. Shepherding consists of caring for and pastoring these souls with prayers, conversations, and the ministering of the Word, so they may find the spiritual path toward a full life in the Body of Christ.',
      'To serve the Lord with excellence and streamline shepherding, integrating new saints into the church life, the Management System of the Shepherding Team and Care Networks was created, already present and active in nearly all states of Brazil, as well as countries in Latin America, Europe, and the United States.',
    ],
  },
  {
    id: 'publishing-house',
    title: 'Arvore da Vida Publishing House',
    logo: { src: `${LOGOS}/publishing-house.webp`, width: 53, height: 58 },
    paragraphs: [
      'Arvore da Vida Publishing House began its activities in 1975, initially under the name Gospel Publishing House. Later, it was called Restoration Publishing House and then Fountain of Life Publishing House, until definitively adopting its current name in 1978, along with the slogan “The preciousness placed in books.” Initially, the publishing house focused primarily on publishing the books of Brother Dong Yu Lan, a mission that continued until his passing in September 2017. Since then, it has published the writings of Brother Pedro Dong.',
      'The publishing house’s goal is to record, in books, the prophetic word ministered by the Holy Spirit through His servants, with the purpose of generating and building up churches. In addition to revelation and spiritual direction, the works focus on the practical application of the Word in the normal church life. The books help readers receive the Spirit and life from the Word by prayerfully meditating on it.',
      'The publications, originally written in Portuguese, are translated into several languages, including Spanish, English, French, Italian, Korean, German, Romanian, and Hungarian. Arvore da Vida Publishing House has released around 1,000 titles and reached approximately 25 million books sold.',
    ],
  },
  // Two sentences from IVPT's own Kingdom Investors page; the full text is on /kingdom-investors.
  // Its logo (the mark) comes from the project's visual identity, not from the IVPT site
  // TODO: i18n (link label)
  {
    id: 'kingdom-investors',
    title: 'Kingdom Investors',
    logo: { src: `${LOGOS}/kingdom-investors.webp`, width: 240, height: 349 },
    paragraphs: [
      'To support this wonderful work, the KINGDOM INVESTORS project was created, consisting of continuous, monthly, or even one-time offerings dedicated to our missions.',
      'The main focus is to have a financial basis that can sustain the propagation of the gospel of the kingdom throughout the earth.',
    ],
    link: { label: 'Learn about Kingdom Investors', url: '/kingdom-investors' },
  },
  {
    id: 'retreat-center',
    title: 'Arvore da Vida Retreat Center (EAV)',
    logo: { src: `${LOGOS}/retreat-center.webp`, width: 480, height: 480 },
    paragraphs: [
      'In service to Instituto Vida Para Todos, Arvore da Vida Retreat Center (EAV) is a space dedicated to hosting Christian and corporate events. Spanning an area of 35 alqueires—a traditional land measure in Brazil (approximately 85 acres) —the EAV has over four decades of experience in hosting large gatherings and conferences.',
      'Since its inauguration in September 1980, idealized by Brother Dong Yu Lan, the EAV has been a strategic place for the oneness and building up of the Body of Christ. Its establishment met the need for a dedicated space for spiritual conferences, independent of external rentals. After much prayer and seeking, the EAV was found and has since become a landmark for the Lord’s work.',
      'With the capacity to host from 100 to 10,000 people, the EAV’s infrastructure is complete and fully functional. It includes 11 air-conditioned rooms, halls, and auditoriums; over 5,500 beds; restaurants with industrial kitchens that can serve up to 10,000 meals per shift; recreational areas; a community center; and one of the largest auditoriums in Latin America. The EAV also offers comprehensive digital services.',
      'Over the years, the EAV has welcomed around 200,000 people annually, hosting an average of 15 to 20 events per year, totaling over 475 events since 1998. Today, it is the main venue for the Ministry of the Word conferences, gathering approximately 20,000 people annually. More than an event center, Arvore da Vida Retreat Center (EAV) is a place where lives are transformed.',
    ],
  },
  // Not on the IVPT site: kept from the home's approved texts until the colleague decides
  // TODO: i18n (description, alt, link label)
  {
    id: 'immersion',
    title: 'Immersion',
    paragraphs: ['Daily devotionals'],
    photo: {
      src: '/images/home/program-immersion.webp',
      alt: 'A hand holding a printed daily devotional',
    },
    link: { label: 'Read the devotionals', url: IMMERSION_URL },
  },
];

// TODO: review the architecture of this service (temporary, built during the site migration)
/** The ministry's programs, shown on the Programs page. */
@Service()
export class ProgramService {
  public readonly all = signal(PROGRAMS).asReadonly();
}
