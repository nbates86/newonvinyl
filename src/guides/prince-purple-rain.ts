import type { Guide } from './types';

const PV = 'https://princevault.com/index.php/Album:_Purple_Rain';
const SDE = 'https://superdeluxeedition.com/reviews/prince-purple-rain-deluxe-review/';
const MD = 'https://www.musicdirect.com/music/vinyl/prince-and-the-revolution-purple-rain-remastered-180g-vinyl-lp';
const W45 = 'https://mail.45worlds.com/vinyl/album/251101';
const TTL = 'https://turntablelab.com/products/prince-and-the-revolution-purple-rain-2015-paisley-park-remaster-180g-vinyl-lp?aff=56039';

export const purpleRain: Guide = {
  slug: 'prince-purple-rain',
  artist: 'Prince',
  artistSlug: 'prince',
  album: 'Purple Rain',
  year: 1984,
  label: 'Warner Bros.',
  cover: {
    url: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/00/17/f2/0017f24f-e580-b77a-71a8-1bc7b75881bf/603497822065.jpg/1000x1000bb.jpg',
    credit: 'Apple Music',
    link: 'https://music.apple.com/album/1746833068',
  },
  author: { name: 'Neil Bates', bio: 'Neil Bates is the founder and editor of New On Vinyl.' },
  families: [
    { id: 'orig-1984', year: '1984', name: 'The original 1984 Warner Bros. pressing', who: 'Warner Bros.', text: 'The US LP, 1-25110, released 25 June 1984. The UK and Europe used 925 110-1.' },
    { id: 'pp-2015', year: '2015', name: 'The Paisley Park remaster', who: 'Prince, at Paisley Park (Bernie Grundman credited by one dealer)', text: 'A 2015 remaster Prince oversaw. The 180 g vinyl came out in 2017 on The Prince Estate.' },
  ],
  checked: '2026-12-20',
  published: '2026-12-20',
  answer:
    'The 180 g LP of the 2015 Paisley Park remaster is the in-print answer and the one Prince himself oversaw. A Super Deluxe Edition reviewer says it is louder than the 2012 version, and says it is not marketed as an audiophile remaster. We found no expert comparison with an original 1984 pressing, so every pick here is low confidence.',
  intro: [
    'Purple Rain has been out on vinyl since 1984, and the evidence we could find on how each pressing sounds is thin. We stick to credits, catalog numbers and what reviewers actually said.',
    'The new remaster is louder than the one before it, and nobody we found has tested it against a clean original on LP. We have not listened to these ourselves.',
  ],
  picks: [
    {
      kind: 'best',
      title: 'Best overall',
      pressing: 'pp-2017',
      oneLine: '2015 Paisley Park remaster on 180 g vinyl (2017)',
      why: [
        'Music Direct credits Bernie Grundman and says "the artist himself supervised".',
        'Super Deluxe Edition says Prince was present for the remastering, and calls the audio "significantly louder" than the 2012 version but fine.',
        'No review we found compares the vinyl with an original, so this is the safe in-print choice, not a proven best.',
      ],
      confidence: 'low',
      sources: ['musicdirect', 'sde'],
    },
    {
      kind: 'original',
      title: 'Best original to hunt',
      pressing: 'us-1984',
      oneLine: '1984 US Warner Bros. 1-25110',
      why: [
        'The 45worlds database lists it as US catalog 1-25110 (25110-1), released 25 June 1984.',
        'One commenter there mentions a hype sticker and an inner sleeve with printed lyrics.',
        'We found no review or runout guide ranking original copies, so condition decides.',
      ],
      confidence: 'low',
      sources: ['w45', 'princevault'],
    },
  ],
  pressings: [
    {
      id: 'pp-2017',
      family: 'pp-2015',
      name: '2015 Paisley Park remaster, 180 g',
      year: '2017',
      label: 'The Prince Estate / Warner',
      catno: 'UPC 093624930242',
      country: 'US',
      mastering: 'Prince at Paisley Park; Music Direct credits Bernie Grundman',
      source: 'Stereo master tapes, per Music Direct',
      format: '1 × 180 g LP, foldout poster',
      price: 'Check current prices',
      verdict: 'great',
      verdictText: 'The in-print pick',
      identify: ['Paisley Park remaster credit', 'Deluxe reflective jacket and foldout poster'],
      notes: 'Dealers disagree on the catalog number, so we show the UPC from Turntable Lab. Music Direct lists the SKU as LDP30242.',
      sources: ['musicdirect', 'sde', 'turntablelab'],
      buy: [
        { shop: 'amazon', query: 'Prince and The Revolution Purple Rain 180g vinyl LP remastered' },
        { shop: 'ebay', query: 'Prince Purple Rain 2015 Paisley Park remaster 180g' },
        { shop: 'musicdirect', url: MD },
      ],
    },
    {
      id: 'us-1984',
      family: 'orig-1984',
      name: '1984 US Warner Bros. first pressing',
      year: '1984',
      label: 'Warner Bros.',
      catno: '1-25110 (25110-1)',
      country: 'US',
      mastering: 'Not credited in our sources',
      source: 'Original tapes',
      format: '1 × LP, with printed lyric inner sleeve',
      price: 'Check recent Discogs sales',
      verdict: 'good',
      verdictText: 'The original, not reviewed against the remaster',
      identify: ['Warner Bros. 1-25110', 'Barcode 07599251101', 'Printed lyric inner sleeve'],
      notes: 'PrinceVault lists Canada 92 51101 and UK and Europe 925 110-1 as other 1984 catalog numbers.',
      sources: ['w45', 'princevault'],
      buy: [
        { shop: 'discogs', query: 'Prince Purple Rain Warner Bros 25110-1 1984' },
        { shop: 'ebay', query: 'Prince Purple Rain 1984 Warner Bros 25110-1' },
      ],
    },
  ],
  faq: [
    {
      q: 'What is the best pressing of Purple Rain?',
      a: 'We found no head-to-head review. The 2015 Paisley Park remaster on 180 g vinyl is the one in print and the one Prince supervised. Confidence is low.',
      sources: ['sde', 'musicdirect'],
    },
    {
      q: 'Is the Purple Rain remaster louder than the original?',
      a: 'Super Deluxe Edition says the 2015 remaster is significantly louder than the 2012 version and not marketed as audiophile. It did not compare the vinyl with the 1984 LP.',
      sources: ['sde'],
    },
    {
      q: 'How do I identify a first pressing of Purple Rain?',
      a: 'The US original is Warner Bros. 1-25110, released 25 June 1984. We found no reliable source on runout codes, so we do not list them.',
      sources: ['w45'],
    },
    {
      q: 'Who mastered the Purple Rain vinyl?',
      a: 'The 2015 remaster was done at Paisley Park under Prince. Music Direct credits Bernie Grundman for the stereo mastering, while the Super Deluxe Edition reviewer says the credits list Joshua A.M. Welton, so the sources disagree.',
      sources: ['musicdirect', 'sde'],
    },
    {
      q: 'Is the Purple Rain 180 g reissue worth buying?',
      a: 'It is the version you can buy new, with a poster and a reflective jacket. We could not find an expert verdict on the pressing quality.',
      sources: ['turntablelab'],
    },
  ],
  sources: [
    { id: 'princevault', title: 'Album: Purple Rain', publisher: 'PrinceVault', url: PV, kind: 'data' },
    { id: 'sde', title: 'Prince, Purple Rain Deluxe review', publisher: 'Super Deluxe Edition', url: SDE, kind: 'expert' },
    { id: 'musicdirect', title: 'Purple Rain: Remastered (180g Vinyl LP)', publisher: 'Music Direct', url: MD, kind: 'dealer' },
    { id: 'w45', title: 'Prince and The Revolution, Purple Rain (25110-1)', publisher: '45worlds', url: W45, kind: 'data' },
    { id: 'turntablelab', title: 'Purple Rain, 2015 Paisley Park remaster, 180g', publisher: 'Turntable Lab', url: TTL, kind: 'dealer' },
  ],
  changelog: [{ date: '2026-12-20', text: 'First published.' }],
  related: ['Sign o the Times', 'Thriller', 'Rumours'],
};
