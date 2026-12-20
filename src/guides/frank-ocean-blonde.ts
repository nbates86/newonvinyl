import type { Guide } from './types';

const HR = 'https://heathenrecords.com.au/blogs/spotlight-on/frank-ocean-blonde-vinyl-rarest-pressings-value-how-to-spot-a-fake';
const DG_2016 = 'https://www.discogs.com/release/9412062-Frank-Ocean-Blond';
const DG_2022 = 'https://www.discogs.com/release/25500877-Frank-Ocean-Blonde';
const BLOG = 'https://blonded.blog/news/holiday-merch-drop';
const LOBF22 = 'https://thelineofbestfit.com/news/frank-ocean-restocks-blonde-vinyl-for-first-time-since-2016';
const LOBF23 = 'https://thelineofbestfit.com/news/frank-ocean-reissues-blonde-album-on-vinyl-for-the-second-time-since-it-dropped-in-2016';
const NME = 'https://www.nme.com/news/music/frank-ocean-selling-blonde-vinyl-merch-24-hours-1873875';
const STOCKX = 'https://stockx.com/frank-ocean-blonde-2xlp-vinyl-black';
const NEON = 'https://neonmusic.co.uk/frank-ocean-blonde-vinyl-price';

export const blonde: Guide = {
  slug: 'frank-ocean-blonde',
  artist: 'Frank Ocean',
  artistSlug: 'frank-ocean',
  album: 'Blonde',
  year: 2016,
  label: 'Boys Don\'t Cry',
  cover: {
    url: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/bb/45/68/bb4568f3-68cd-619d-fbcb-4e179916545d/BlondCover-Final.jpg/1000x1000bb.jpg',
    credit: 'Apple Music',
    link: 'https://music.apple.com/us/album/blonde/1146195596',
  },
  author: { name: 'Neil Bates', bio: 'Neil Bates is the founder and editor of New On Vinyl.' },
  families: [
    { id: 'bf-2016', year: '2016', name: 'The 2016 Black Friday pressing', who: 'Mastered by Mike Dean; cut by "KR" and pressed at Optimal Media, Germany', text: 'The first official vinyl, made with XL Recordings and sold on Frank Ocean\'s website for 24 hours on Black Friday, 25 November 2016. The sleeve and labels read "Blond". Back-ordered copies shipped later without the sticker.' },
    { id: 'blonded-2022', year: '2022 to now', name: 'The Blonded repress', who: 'Mastered by Mike Dean; plated by GZ Media; Precision Record Pressing', text: 'The second official vinyl, catalogue BLNDD002, first sold through the Blonded store on 17 December 2022 for $65, with a lyrics foldout and a poster. Identical runs were restocked in December 2023, November 2024 and April 2026. The sleeve says "Made in Czech Republic".' },
  ],
  checked: '2026-12-20',
  published: '2026-12-20',
  answer:
    'Blonde has only two official vinyl pressings, both mastered by Mike Dean, and no published review compares their sound. Buy the Blonded repress (BLNDD002): it costs $65 when Frank Ocean\'s store restocks it, which has happened four times since 2022, or about $160 to $180 on resale. The 2016 Black Friday "Blond" pressing (XL 862160000302) is the collectible, at a median near $400. Any coloured vinyl is a bootleg.',
  intro: [
    'Blonde launched as an Apple Music exclusive in 2016, and the vinyl has been just as hard to get. There are two official pressings: the 2016 Black Friday copies made with XL Recordings, and the Blonded repress first sold in December 2022 and restocked several times since.',
    'Both carry Mike Dean\'s mastering, but they were cut and plated separately, as the runouts show. Audiophile magazines have not reviewed either, so this guide is mostly about which to buy, what to pay and how to avoid the many bootlegs. We lean on Discogs runout data, news reports of each sale and a record shop\'s collector guide, and say where the evidence stops.',
  ],
  picks: [
    {
      kind: 'best',
      title: 'Best to buy',
      pressing: 'blonded-2022',
      oneLine: 'Blonded repress, BLNDD002, black 2-LP gatefold with lyrics foldout and poster',
      why: [
        'It is official and carries the same Mike Dean mastering credit as the 2016 pressing, at a fraction of the price.',
        'The Blonded store sold it for $65 in December 2022 and has restocked the identical pressing in December 2023, November 2024 and April 2026. If you can wait for the next restock, you will pay list price.',
        'On resale it sells for a Discogs median of about $178, and StockX averaged about $160 over three months. Discogs members rate it 4.91 out of 5 from over 3,700 ratings, a score that covers the album as well as the pressing.',
        'No review compares its sound with the 2016 pressing. Our confidence is about value and legitimacy, not sound.',
      ],
      confidence: 'medium',
      sources: ['discogs-2022', 'blonded-blog', 'lobf-2022', 'lobf-2023', 'stockx', 'heathen'],
    },
    {
      kind: 'original',
      title: 'Best original to hunt',
      pressing: 'bf-2016',
      oneLine: '2016 Black Friday "Blond", XL 862160000302, runouts beginning XLLP846',
      why: [
        'It was on sale for 24 hours on Black Friday 2016 and is the only first-edition vinyl. Heathen Records reports Discogs sales from about $247 to $971 with a median near $400.',
        'Dealers sometimes claim 1,000 copies, but Discogs users report owning about 8,700, so it is scarce rather than rare.',
        'You are paying for the first edition, not for a known difference in sound.',
      ],
      confidence: 'medium',
      sources: ['discogs-2016', 'heathen', 'nme-2016'],
    },
    {
      kind: 'avoid',
      title: 'Skip',
      pressing: 'bootleg',
      oneLine: 'Any coloured vinyl, "helmet" artwork or runouts that do not match',
      why: [
        'Both official pressings are black vinyl only. Heathen Records and Neon Music both say pink, white, yellow, green and marbled copies are bootlegs.',
        'Heathen also flags black-and-white "helmet" covers, claimed 2016 copies without "XLLP846" in the runout, and claimed 2022 copies missing the lyrics foldout or poster.',
        'Bootlegs circulated even before the official vinyl. Ask for photos of the sleeve back, both labels, all four runouts and the inserts before you pay.',
      ],
      confidence: 'medium',
      sources: ['heathen', 'neon'],
    },
  ],
  pressings: [
    {
      id: 'blonded-2022',
      family: 'blonded-2022',
      name: 'Blonded repress',
      year: '2022; restocked 2023, 2024 and 2026',
      label: 'Blonded',
      catno: 'BLNDD002',
      country: 'US label; sleeve says "Made in Czech Republic"',
      mastering: 'Mike Dean',
      source: 'Not documented in our sources',
      plant: 'Precision Record Pressing (10-95703); plated by GZ Media (244489E)',
      format: '2 × LP, black, gatefold, 12" × 36" lyrics foldout and 12" × 24" double-sided poster',
      price: '$65 at the Blonded store on restock; about $178 median on Discogs ($120 to $240); about $160 on StockX',
      verdict: 'best',
      verdictText: 'Best to buy',
      runout: [
        '10-95703  BLNDD002-A 244489E1/…',
        '10-95703  BLNDD002-B 244489E2/…',
        '10-95703  BLNDD002-C 244489E3/…',
        '10-95703 or 10-95704  BLNDD002-D 244489E4/…',
      ],
      identify: [
        'Barcode 810019311727 or 810019310027',
        'Runouts with Precision\'s "10-95703" and GZ\'s "244489E" plus a side letter',
        'Lyrics foldout with a note titled "Cost of Master Recordings"',
        'Poster sides credit Wolfgang Tillmans and Michael Marcelle & Nejc Prah',
      ],
      notes: 'Heathen warns that some European bootlegs also print BLNDD002, so the catalogue number alone does not prove a copy is real. Check the barcode, runouts and inserts together. About 35,700 Discogs members own one.',
      sources: ['discogs-2022', 'blonded-blog', 'lobf-2022', 'lobf-2023', 'stockx', 'heathen'],
      discogs: DG_2022,
      buy: [
        { shop: 'discogs', query: 'Frank Ocean Blonde BLNDD002' },
        { shop: 'ebay', query: 'Frank Ocean Blonde vinyl BLNDD002 official 2LP' },
      ],
    },
    {
      id: 'bf-2016',
      family: 'bf-2016',
      name: '2016 Black Friday pressing',
      year: '2016',
      label: 'XL Recordings / Boys Don\'t Cry',
      catno: '862160000302',
      country: 'Pressed in Germany',
      mastering: 'Mike Dean; lacquers cut by "KR"',
      source: 'Not documented in our sources',
      plant: 'Optimal Media, Germany',
      format: '2 × LP, black, gatefold',
      price: 'About $400 median per Heathen Records ($247 to $971); Discogs listings from $350',
      verdict: 'great',
      verdictText: 'The collectible',
      runout: [
        'XLLP 846 VV BG55863-01 A1 KR',
        'XLLP846 T1 BG55863-01 B1 KR',
        'XLLP846 BG55863-02 C1 KR VV',
        'XLLP846 BG55863-02 D1 KR',
      ],
      identify: [
        'Barcode 883958014219',
        'Title printed "Blond" on the sleeve and labels',
        'Earliest copies carry a "Black Friday" sticker on the shrinkwrap; back-ordered copies have none and list XL on the back',
      ],
      sources: ['discogs-2016', 'heathen', 'nme-2016'],
      discogs: DG_2016,
      buy: [
        { shop: 'discogs', query: 'Frank Ocean Blond 862160000302 XL' },
        { shop: 'ebay', query: 'Frank Ocean Blond 2016 Black Friday vinyl XLLP846' },
      ],
    },
    {
      id: 'bootleg',
      family: 'blonded-2022',
      name: 'Unofficial copies',
      year: 'Various, some from before 2016',
      label: 'Various, sometimes a fake Blonded label',
      catno: 'Often copied from the official ones',
      country: 'Various',
      mastering: 'Unknown',
      source: 'Unknown',
      format: 'Often coloured or marbled vinyl',
      price: 'Not applicable',
      verdict: 'avoid',
      verdictText: 'Avoid',
      identify: [
        'Any colour other than black',
        'Black-and-white "helmet" or other alternative artwork',
        'Runouts without "XLLP846" (2016) or "BLNDD002" with "244489E" (2022)',
        'No lyrics foldout or poster on a claimed Blonded copy',
      ],
      sources: ['heathen', 'neon'],
      buy: [],
    },
  ],
  faq: [
    {
      q: 'What is the best pressing of Blonde on vinyl?',
      a: 'For nearly everyone, the Blonded repress (BLNDD002). It is official, carries the same Mike Dean mastering credit as the 2016 pressing and costs $65 when the store restocks it. No review has found a sound difference between the two.',
      sources: ['discogs-2022', 'blonded-blog', 'heathen'],
    },
    {
      q: 'How do I tell the 2016 and 2022 Blonde pressings apart?',
      a: 'The 2016 pressing is XL 862160000302, barcode 883958014219, with "XLLP846" and "KR" in the runout and "Blond" on the labels. The 2022 pressing is BLNDD002, barcode 810019311727 or 810019310027, with "10-95703" and "244489E" in the runout, plus a lyrics foldout and poster.',
      sources: ['discogs-2016', 'discogs-2022'],
    },
    {
      q: 'How can I tell if my Blonde vinyl is a bootleg?',
      a: 'If it is coloured, it is fake: both official pressings are black. Then check the runouts against the official ones, the barcode, and the inserts. A Blonded copy should have the 12" × 36" lyrics foldout and the 12" × 24" poster.',
      sources: ['heathen', 'neon', 'discogs-2022'],
    },
    {
      q: 'Will Frank Ocean restock the Blonde vinyl?',
      a: 'He has done so regularly. The Blonded store sold it in December 2022, then restocked the same pressing in December 2023, November 2024 and April 2026. Waiting for the next one saves you about $100 over resale prices.',
      sources: ['discogs-2022', 'lobf-2022', 'lobf-2023', 'heathen'],
    },
    {
      q: 'How much is the Blonde Black Friday vinyl worth?',
      a: 'Heathen Records reports Discogs sales from about $247 to $971 with a median near $400 as of October 2026. Discogs currently lists copies from $350.',
      sources: ['heathen', 'discogs-2016'],
    },
    {
      q: 'How many copies of the 2016 Blonde vinyl exist?',
      a: 'Nobody has published a number. Dealers sometimes say 1,000, but Discogs users report owning about 8,700, and back-ordered copies kept shipping after the 24-hour sale.',
      sources: ['heathen', 'discogs-2016'],
    },
    {
      q: 'Why does the Blonde vinyl say "Blond"?',
      a: 'The cover and the 2016 labels use "Blond", while the album was marketed as "Blonde". It is not a misprint, and both spellings appear on official copies.',
      sources: ['heathen', 'discogs-2016'],
    },
  ],
  sources: [
    { id: 'discogs-2016', title: 'Frank Ocean, Blond (2016 XL pressing, runouts)', publisher: 'Discogs', url: DG_2016, kind: 'data' },
    { id: 'discogs-2022', title: 'Frank Ocean, Blonde (Blonded BLNDD002, credits, runouts, prices)', publisher: 'Discogs', url: DG_2022, kind: 'data' },
    { id: 'heathen', title: 'Frank Ocean Blonde vinyl: rarest pressings, value and how to spot a fake', publisher: 'Heathen Records', url: HR, kind: 'dealer', date: '2026' },
    { id: 'blonded-blog', title: 'Blonded reissues Blonde on vinyl with holiday merch drop', publisher: 'blonded.blog', url: BLOG, kind: 'community', date: '2022' },
    { id: 'lobf-2022', title: 'Frank Ocean restocks Blonde vinyl for first time since 2016', publisher: 'The Line of Best Fit', url: LOBF22, kind: 'data', date: '2022' },
    { id: 'lobf-2023', title: 'Frank Ocean reissues Blonde on vinyl for the second time', publisher: 'The Line of Best Fit', url: LOBF23, kind: 'data', date: '2023' },
    { id: 'nme-2016', title: 'Frank Ocean selling Blonde vinyl and merch for 24 hours', publisher: 'NME', url: NME, kind: 'data', date: '2016' },
    { id: 'stockx', title: 'Frank Ocean Blonde 2XLP vinyl, sales data', publisher: 'StockX', url: STOCKX, kind: 'data' },
    { id: 'neon', title: 'Frank Ocean Blonde vinyl price guide', publisher: 'Neon Music', url: NEON, kind: 'community', date: '2025' },
  ],
  changelog: [
    { date: '2026-12-20', text: 'First published.' },
    { date: '2026-12-20', text: 'Rebuilt with full runouts for both pressings, restock history, resale prices and a fuller bootleg checklist.' },
  ],
  related: ['Channel Orange', 'Endless', 'Nostalgia, Ultra'],
};
