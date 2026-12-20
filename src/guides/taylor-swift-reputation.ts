import type { Guide } from './types';

const MYVD = 'https://sites.google.com/view/myvinyldiscography/vinyl-research/taylor-swift-completionism';

export const taylorSwiftReputation: Guide = {
  slug: 'taylor-swift-reputation',
  artist: 'Taylor Swift',
  artistSlug: 'taylor-swift',
  album: 'reputation',
  year: 2017,
  label: 'Big Machine',
  cover: {
    url: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/eb/e6/06/ebe606da-e00f-82d3-47f3-b79904eed541/17UM1IM24651.rgb.jpg/1000x1000bb.jpg',
    credit: 'Apple Music',
    link: 'https://music.apple.com/us/album/reputation/1440933849',
  },
  author: {
    name: 'Neil Bates',
    bio: 'Neil Bates is the founder and editor of New On Vinyl.',
  },
  families: [
    { id: 'gz-picture', year: '2017 onward', name: 'The GZ Media picture discs', who: 'Pressed at GZ Media, Czech Republic', text: 'The standard retail release is a 2-LP picture disc, catalog BMRCO0600F. Collector research says it has been repressed at GZ and its Canadian subsidiary Precision repeatedly from 2020 to 2026.' },
    { id: 'precision-orange', year: '2017', name: 'The Precision orange translucent', who: 'Precision Record Pressing, Canada', text: 'A limited FYE edition of 3,000 copies, described by one collector source as the best-sounding non-picture-disc pressing. Another dealer blog says it could not find a documented official colored edition, so the evidence disagrees.' },
  ],
  checked: '2026-12-20',
  published: '2026-12-20',
  answer:
    'reputation was only ever released as a picture disc in shops, so the standard copy is a 2-LP picture disc, BMRCO0600F, which is normally a little noisier than a black record. If you want the best sound, collector research points to the 2017 FYE orange translucent, pressed in Canada and limited to 3,000, but one dealer blog says it cannot find an official colored edition, so verify the runout before paying a premium. Confidence is low.',
  intro: [
    'reputation has no black vinyl. The shop copy is a pair of picture discs, so the real question is whether you want that or a rare colored variant.',
    'We found very little published listening. The orange pick rests on one collector source, and a dealer blog disagrees that it exists. We have not listened to these pressings ourselves.',
  ],
  picks: [
    {
      kind: 'best',
      title: 'Best sounding, with a catch',
      pressing: 'orange-2017',
      oneLine: '2017 FYE orange translucent, Precision Record Pressing, 3,000 copies',
      why: [
        'The collector catalogue calls it the best-sounding non-picture-disc pressing.',
        'A dealer blog (Heathen Records) says it found no documented official colored edition, so check the runout and Discogs photos before you buy.',
      ],
      confidence: 'low',
      sources: ['myvd', 'heathen'],
    },
    {
      kind: 'value',
      title: 'Best new copy',
      pressing: 'picture-disc',
      oneLine: 'The 2-LP picture disc, BMRCO0600F, from a recent repress',
      why: [
        'It is the only version sold new. Heathen Records says picture discs usually have more surface noise than black vinyl, which is normal for the format.',
        'Collector research shows repeated repressing, with later gatefolds "noticeably not as glossy" than the original.',
      ],
      confidence: 'low',
      sources: ['heathen', 'myvd', 'rep-essay'],
    },
    {
      kind: 'original',
      title: 'Best original to hunt',
      pressing: 'picture-disc',
      oneLine: 'An early 2017 picture disc with older GZ runout (/X indices)',
      why: [
        'Older GZ runouts use the /X index system and newer ones use seven-digit stamper numbers, so you can date a copy from the dead wax.',
        'We found no review saying early copies sound better.',
      ],
      confidence: 'low',
      sources: ['rep-essay'],
    },
  ],
  pressings: [
    {
      id: 'orange-2017',
      family: 'precision-orange',
      name: '2017 FYE orange translucent',
      year: '2017',
      label: 'Big Machine',
      catno: 'BMRCO0600G (sticker) / BMRCO0600F',
      country: 'Canada',
      mastering: 'Not documented',
      source: 'Not documented',
      plant: 'Precision Record Pressing',
      format: '2 LP, orange translucent, limited to 3,000, FYE exclusive',
      price: 'Collector price; check recent sales',
      verdict: 'great',
      verdictText: 'Reported best sound, disputed',
      identify: ['FYE hype sticker BMRCO0600G', 'Precision mark in the runout'],
      notes: 'One dealer blog could not find an official colored edition. Check the runout and sleeve photos on Discogs before paying more than a standard copy costs.',
      sources: ['myvd', 'heathen'],
      buy: [
        { shop: 'ebay', query: 'Taylor Swift reputation orange translucent vinyl FYE' },
        { shop: 'discogs', query: 'Taylor Swift reputation orange translucent' },
      ],
    },
    {
      id: 'picture-disc',
      family: 'gz-picture',
      name: 'Standard picture disc',
      year: '2017 to now',
      label: 'Big Machine',
      catno: 'BMRCO0600F',
      country: 'Czech Republic / Canada',
      mastering: 'Not documented',
      source: 'Not documented',
      plant: 'GZ Media; later Precision (Canada)',
      format: '2 LP picture discs, gatefold, printed inner sleeves',
      price: 'Check current listings',
      verdict: 'mixed',
      verdictText: 'Fine, but noisier than black vinyl',
      identify: [
        'Catalog BMRCO0600F, barcode 843930033157',
        'Runout reads BMRC 00600F-A or similar; some sealed copies have a Made in Canada sticker',
      ],
      runout: ['BMRC 00600F-A'],
      notes: 'The 2022 Canadian repress has a gatefold and sleeves noticeably less glossy than the original, per collector research.',
      sources: ['heathen', 'rep-essay', 'myvd'],
      buy: [
        { shop: 'amazon', query: 'Taylor Swift reputation vinyl picture disc' },
        { shop: 'ebay', query: 'Taylor Swift reputation picture disc BMRCO0600F' },
      ],
    },
  ],
  faq: [
    {
      q: 'Is there a black vinyl of reputation?',
      a: 'We found none in the collector catalog or store listings. The shop version is a 2-LP picture disc.',
      sources: ['myvd', 'heathen'],
    },
    {
      q: 'Do picture discs sound worse?',
      a: 'They usually have more surface noise than black vinyl, which Heathen Records calls normal for the format and not a fault.',
      sources: ['heathen'],
    },
    {
      q: 'Is the orange reputation vinyl real?',
      a: 'Collector research lists a 2017 FYE orange translucent from Precision, limited to 3,000. A dealer blog says it could not find a documented official colored edition. Check the runout and Discogs photos before you pay.',
      sources: ['myvd', 'heathen'],
    },
    {
      q: 'Is reputation vinyl going out of print?',
      a: 'A collector essay from April 2026 says out-of-print rumors are unsubstantiated, though no restock had been confirmed by February 2026.',
      sources: ['rep-essay'],
    },
    {
      q: 'How do I identify an official reputation picture disc?',
      a: 'It is two picture discs in a gatefold with Big Machine branding, catalog BMRCO0600F and barcode 843930033157.',
      sources: ['heathen'],
    },
  ],
  sources: [
    { id: 'myvd', title: 'Taylor Swift completionism: every pressing, with runouts', publisher: 'My Vinyl Discography (collector research)', url: MYVD, kind: 'community' },
    { id: 'rep-essay', title: 'Reputation will return', publisher: 'My Vinyl Discography', url: 'https://sites.google.com/view/myvinyldiscography/vinyl-research/essays/reputation-will-return', kind: 'community', date: '2026-04-21' },
    { id: 'heathen', title: 'On the Record: Taylor Swift, Reputation vinyl, orange pressing, value and how to identify it', publisher: 'Heathen Records (Mick Wells)', url: 'https://heathenrecords.com.au/blogs/spotlight-on/on-the-record-taylor-swift-reputation-vinyl-orange-pressing-value-how-to-identify-it', kind: 'dealer', date: '2025-12-14' },
  ],
  changelog: [{ date: '2026-12-20', text: 'First published.' }],
  related: ['1989', 'Lover', 'folklore'],
};
