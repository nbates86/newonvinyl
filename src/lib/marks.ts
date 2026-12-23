import { guides } from '../guides';
import type { Guide, Pressing } from '../guides/types';

/** When the marks page was last checked (YYYY-MM-DD). */
export const IDENTIFY_CHECKED = '2026-12-23';

/** A mark found in the runout, what it means, and how to spot it in our own guide data. */
export interface Mark {
  /** As it looks in the runout. */
  mark: string[];
  name: string;
  /** What people type for a symbol that isn't on a keyboard. */
  typed?: string;
  text: string;
  /** Finds the mark in a runout. Also used by the lookup box, so it must work on what a reader types. */
  re?: RegExp;
  /** The guide must also credit this name, so an unrelated "CB" or "BG" never links here. */
  credit?: RegExp;
  /** Hand-picked examples (guide slug, pressing id) for marks too short to search for. */
  refs?: [string, string][];
  sources?: string[];
}
export interface MarkGroup { id: string; title: string; intro: string; marks: Mark[] }

export const markSources = [
  { id: 'vmp', title: 'A guide to deciphering dead wax', publisher: 'Vinyl Me, Please', url: 'https://vinylmeplease.com/magazine/guide-deciphering-dead-wax' },
  { id: 'vd-first', title: 'First pressings, label variations and dead wax', publisher: 'Vinyl Discovery', url: 'https://vinyldiscovery.blogspot.com/2016/12/first-pressings-label-variations-and.html' },
  { id: 'vd-plants', title: 'LP pressing rings and plant marks', publisher: 'Vinyl Discovery', url: 'https://vinyldiscovery.blogspot.com/2018/02/lp-pressing-rings.html' },
  { id: 'zappa', title: 'Pressing plants', publisher: 'Zappa Frenzy', url: 'https://www.home.zappafrenzy.com/?p=18842' },
  { id: 'myvinyl', title: 'Vinyl companies A to Z', publisher: 'My Vinyl Discography', url: 'https://sites.google.com/view/myvinyldiscography/vinyl-research/vinyl-companies-a-z' },
  { id: 'vovyl', title: "A collector's guide to American vinyl LP pressings", publisher: 'Vovyl', url: 'https://www.vovyl.com/blog/a-collectors-guide-to-american-vinyl-lp-pressings' },
  { id: 'peckham', title: 'George Peckham', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/George_Peckham' },
  { id: 'ludwig', title: 'Bob Ludwig', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Bob_Ludwig' },
  { id: 'sterling', title: 'Bob Ludwig: the mastering master bids farewell (part 2)', publisher: 'Stereophile', url: 'https://stereophile.com/content/bob-ludwig151the-mastering-master-bids-farewell-part-2' },
  { id: 'tml', title: 'Records tagged TML', publisher: 'The Skeptical Audiophile (Better Records)', url: 'https://ontherecord.co/tag/tml/' },
  { id: 'mofi', title: 'Mobile Fidelity Sound Lab', publisher: 'Enjoy the Music', url: 'https://enjoythemusic.com/magazine/special_feature/0820/Mobile_Fidelity_Sound_Lab.htm' },
  { id: 'matrix', title: 'Matrix number', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Matrix_number' },
  { id: 'columbia-code', title: 'Cracking the Columbia Records code', publisher: 'Analog Planet', url: 'https://www.analogplanet.com/node/120712' },
  { id: 'emi', title: 'Secrets from the dead-wax', publisher: 'Pspatial Audio', url: 'https://pspatialaudio.com/deadwax.htm' },
  { id: 'parlophone', title: 'Parlophone LP edition and date decoding', publisher: 'Beatlesite', url: 'https://beatlesite.blogspot.com/2008/05/parlophone-lp-edition-and-date-decoding.html' },
  { id: 'barcodes', title: 'The introduction of barcodes on LPs', publisher: '45worlds', url: 'https://mail.45worlds.com/vinyl/ab_list.php?li=10357' },
  { id: 'labels', title: 'Columbia label guide', publisher: 'CVinyl', url: 'https://cvinyl.com/labelguides/columbia.php' },
];

export const markGroups: MarkGroup[] = [
  {
    id: 'engineers', title: 'Mastering engineers',
    intro: 'Initials or a name, usually scratched by hand. They tell you who cut the disc, which often matters more to the sound than the year on the sleeve.',
    marks: [
      { mark: ['RL'], name: 'Bob Ludwig', text: 'Cut at Sterling Sound, then at Masterdisk until the end of 1992, when Gateway opened. The studio mark beside the RL helps date the record.', re: /\bRL\b/, credit: /Ludwig/, sources: ['vmp', 'ludwig'] },
      { mark: ['BG'], name: 'Bernie Grundman', text: 'Common on audiophile reissues. Several 1970s originals credited to Grundman, including Aja, carry no initials, so a missing BG proves nothing.', re: /\bBG\b/, credit: /Grundman/, sources: ['vmp'] },
      { mark: ['CB'], name: 'Chris Bellman', text: 'Cuts at Bernie Grundman Mastering. Look for it on Warner and Rhino reissues from 2009 on.', re: /\bCB\b/, credit: /Bellman/, sources: ['vd-first'] },
      { mark: ['KPG', 'KPG@CA', 'KPG@ATM'], name: 'Kevin Gray', text: '“@CA” is Cohearent Audio. “@ATM” is AcousTech Mastering, found on earlier work. “KPG&SH” or “KPG/SH” adds Steve Hoffman.', re: /\bKP?G\s?[@&/]|\bKPG\b|KEVIN GRAY/i, credit: /Gray/, sources: ['vd-first'] },
      { mark: ['PORKY', 'PECKO DUCK'], name: 'George Peckham', text: 'The British cutter known for “A Porky Prime Cut” and for jokes in the dead wax. The two names are the same person, often one on each side.', re: /PORKY|PECK?O/i, credit: /Peckham/, sources: ['peckham', 'vmp'] },
      { mark: ['LH'], name: 'Lee Hulko', text: 'A founder of Sterling Sound, usually next to a STERLING stamp on 1970s records.', re: /\bLH\b/, credit: /Hulko/, sources: ['vd-first', 'vovyl', 'sterling'] },
      { mark: ['VAN GELDER', 'RVG'], name: 'Rudy Van Gelder', text: 'Stamped or etched on jazz records that Van Gelder cut in person. Modern reissues cut by someone else will not have it.', re: /VAN GELDER|\bRVG\b/i, credit: /Van Gelder/, sources: ['vd-first'] },
      { mark: ['RKS'], name: 'Ryan K. Smith', text: 'Sterling Sound. Common on current pop pressings and on jazz reissues.', re: /\bRKS\b/, credit: /Smith/, sources: ['vd-first', 'myvinyl'] },
      { mark: ['JN-H'], name: 'Joe Nino-Hernes', text: 'Sterling Sound, Nashville. On repressings it can be the sign that a side was cut again.', re: /\bJN-?H\b/, credit: /Nino-Hernes|JN-H/, sources: ['myvinyl'] },
      { mark: ['RJ'], name: 'Ray Janos', text: 'Sterling Sound, mostly on records from the 2000s and 2010s.', re: /\bRJ\b/, credit: /Janos/, sources: ['vd-first'] },
      { mark: ['MILES', 'ROOM 30'], name: 'Miles Showell', text: 'Room 30 is Showell’s cutting room at Abbey Road. “½ SPEED” means the disc was cut with the lathe and the master both running at half speed.', re: /\bMILES\b|ROOM\s?30/i, credit: /Showell/, sources: ['vmp'] },
      { mark: ['TIMTOM', 'TY'], name: 'Tim Young', text: 'Cut at CBS in London in the late 1970s and later at Metropolis. The same mark is on the first UK copies of London Calling and on the current European reissue.', re: /\btimtom\b|\bty(-cbs)?\b/i, credit: /Tim Young/ },
      { mark: ['AT/GP'], name: 'George Piros', text: 'Atlantic Studios, New York, in the early 1970s. “AT” is the studio and “GP” is Piros. It appears on Atlantic’s own records and on labels it distributed, such as Capricorn.', re: /\bAT\s?\/\s?GP\b/, credit: /Piros/ },
      { mark: ['KP'], name: 'Ken Perry', text: 'Capitol Mastering in the 1970s. On Rumours it sits beside the MASTERED BY CAPITOL stamp.', re: /\bKP\b/, credit: /Ken Perry/ },
      { mark: ['HW'], name: 'Howie Weinberg', text: 'Masterdisk, New York. Look for it on rock records of the late 1980s.', re: /\bHW\b/, credit: /Weinberg/, sources: ['vovyl'] },
      { mark: ['SR/2'], name: 'Stan Ricker', text: 'The cutter of early Mobile Fidelity LPs. You will find the “/2” on discs cut at half speed.', re: /\bSR\s?\/?2\b/, credit: /Ricker/, sources: ['mofi'] },
      { mark: ['KW@MoFi'], name: 'Krieg Wunderlich', text: 'Mobile Fidelity again, on its modern LPs and One-Step sets.', re: /\bKW\s?@/i, credit: /Wunderlich/ },
    ],
  },
  {
    id: 'studios', title: 'Mastering studios',
    intro: 'Often a neat machine stamp rather than handwriting. It names the place where the lacquer was cut, not where the record was pressed.',
    marks: [
      { mark: ['STERLING'], name: 'Sterling Sound', text: 'In New York from 1968, later in Nashville too. Look for initials beside it to find the engineer.', re: /STERLING/i, credit: /Sterling|Marino|RKS|Janos|Hulko|Jensen/, sources: ['vmp', 'sterling'] },
      { mark: ['MASTERDISK'], name: 'Masterdisk', text: 'New York. With “RL” beside it, the cut is Bob Ludwig’s from before 1993.', re: /MASTERDISK/i, credit: /Masterdisk/i, sources: ['ludwig'] },
      { mark: ['TML', 'TML-M', 'TML-S', 'TML-X'], name: 'The Mastering Lab', text: 'Doug Sax’s studio. The extra letter varies from side to side on the same copy, so don’t read it as an earlier or later pressing.', re: /\bT\.?M\.?L\b/, credit: /Mastering Lab|Sax/, sources: ['tml'] },
      { mark: ['MASTERED BY CAPITOL'], name: 'Capitol Mastering', text: 'Los Angeles. It says who cut the record. Copies with this stamp were pressed at many plants.', re: /MASTERED BY CAPITOL/i, credit: /Capitol/, sources: ['myvinyl'] },
      { mark: ['NRP'], name: 'Nashville Record Productions', text: 'Usually on records pressed across town at United. “WG” next to it is Wes Garland.', re: /\bNRP\b/, credit: /Nashville Record Productions|Garland/, sources: ['myvinyl'] },
      { mark: ['SST'], name: 'SST, Germany', text: 'A cutting studio, not a plant. The one or two letters beside it point to the engineer, such as “Kr” for Daniel Krieger.', re: /\bSST\b/, credit: /SST/, sources: ['myvinyl', 'zappa'] },
    ],
  },
  {
    id: 'plants', title: 'Pressing plants',
    intro: 'These tell you which factory made your copy. Big sellers were pressed at several plants at once, so two different marks can both be first pressings.',
    marks: [
      { mark: ['✲', 'LW'], typed: 'star, asterisk, *', name: 'Capitol, Los Angeles', text: 'A small star. “LW” appears on records Capitol pressed for Warner Bros.', re: /[✲☆✱]|\bLW\s?\d*\b/, credit: /Los Angeles|Capitol/, sources: ['zappa', 'vd-plants'] },
      { mark: ['—◁', 'WW'], typed: 'rifle, arrow, triangle, wine glass', name: 'Capitol, Winchester', text: 'A line with a triangle at the end, which collectors call the rifle or the wine glass. “WW” on Warner Bros. records.', re: /[—-]+\s?[◁<]|\bWW\b/, credit: /Winchester/, sources: ['zappa', 'vd-first', 'vovyl'] },
      { mark: ['0', 'JW'], name: 'Capitol, Jacksonville', text: 'A zero on its own. “JW” on Warner Bros. records.', re: /\bJW\s?\d+\b/, credit: /Jacksonville/, sources: ['zappa', 'vd-plants'] },
      { mark: ['IAM in a triangle'], name: 'Capitol, Scranton', text: 'The stamp of the machinists’ union, seen from about 1963 to 1973.', re: /\bIAM\b/, sources: ['vd-first', 'vmp'] },
      { mark: ['T', 'CT', 'CTH'], name: 'Columbia, Terre Haute', text: 'Often with a number, as in T1. Copies of Blood on the Tracks pressed here also have a P in front of the matrix, so read the whole runout before you name the plant.', re: /\bCTH?\d*\b|\bT[12]\b/, refs: [['bob-dylan-blood-on-the-tracks', 'us-1975']], sources: ['zappa', 'vd-plants'] },
      { mark: ['P', 'CP'], name: 'Columbia, Pitman', text: 'A small stamped P that can be very faint.', re: /\bCP(-?\d)?\b/, refs: [['creedence-clearwater-revival-cosmos-factory', 'orc-1983'], ['the-doors-the-doors', 'us-stereo'], ['santana-abraxas', 'us-quad']], sources: ['zappa', 'vd-first'] },
      { mark: ['S', 'CSM'], name: 'Columbia, Santa Maria', text: 'Often with a number for the stamper. Some copies have the S backwards.', re: /\bCSM\b|\b1S\b|Ƨ/, credit: /Santa Maria/, sources: ['zappa', 'vd-plants'] },
      { mark: ['◈-P-◈', '◈-G-◈'], typed: 'diamond', name: 'MCA, Pinckneyville and Gloversville', text: 'P for Pinckneyville, Illinois. G for Gloversville, New York.', re: /◈/, credit: /MCA|Pinckneyville/, sources: ['zappa', 'vd-plants'] },
      { mark: ['H', 'I', 'R'], name: 'RCA: Hollywood, Indianapolis, Rockaway', text: 'One stamped letter, for the plant’s name.', refs: [['creedence-clearwater-revival-cosmos-factory', 'us-original'], ['david-bowie-ziggy-stardust', 'us-1972']], sources: ['zappa', 'vd-plants'] },
      { mark: ['SP', 'SRC'], name: 'Specialty Records, Pennsylvania', text: 'SRC is a logo: a large S with a small R and C in its curves. Common on Atlantic, Elektra and Warner LPs.', re: /\bSP\s?\d-\d|\bSP\d?\b(?!\s?\d)|\bSRC\b/, credit: /Specialty/, sources: ['vd-first', 'vd-plants'] },
      { mark: ['MR in a circle', '△ and a number'], typed: 'triangle, delta', name: 'Monarch, Los Angeles', text: 'The circled MR is Monarch’s own. The triangle and number alone are less certain, because records pressed at Allied carry one too.', re: /[△Δ]\s?\d{4,}|\bMR\b/, refs: [['the-doors-the-doors', 'us-stereo'], ['prince-purple-rain', 'us-1984']], sources: ['vd-first', 'zappa'] },
      { mark: ['Ⓤ'], typed: 'u, circled u, u in a circle', name: 'United Record Pressing, Nashville', text: 'A U in a circle, on US pressings.', re: /[Ⓤⓤ]/, credit: /United/, sources: ['vmp', 'myvinyl'] },
      { mark: ['16024.1(3)'], name: 'RTI, California', text: 'Five digits, a point, the side, then a number in brackets. Records pressed elsewhere can carry it if RTI made the metal parts.', re: /\b\d{4,5}\.\d\s?\(\d/, credit: /RTI|Record Technology/, sources: ['vd-plants', 'myvinyl'] },
      { mark: ['QRP'], name: 'Quality Record Pressings, Kansas', text: 'The Acoustic Sounds plant. Plenty of its records have no mark at all.', re: /\bQRP\b/, credit: /Quality Record|QRP/ },
      { mark: ['268961E1'], name: 'GZ Media, Czech Republic', text: 'Six digits and an E, then the side: E1 is side one, E2 side two. GZ also makes metal parts for other plants, so look for a second plant code.', re: /\b\d{5,6}E\d/, credit: /GZ/, sources: ['myvinyl'] },
      { mark: ['MRP5224'], name: 'Memphis Record Pressing', text: 'Often printed beside a GZ number. In that case GZ made the metal and Memphis pressed the record.', re: /\bMRP\s?\d+/, credit: /Memphis/, sources: ['myvinyl'] },
      { mark: ['BD11539-01 A1'], name: 'Optimal Media, Germany', text: 'Starts with B, then a job number, disc number and side. “A1” here is Optimal’s own cut number. It doesn’t mean a first pressing of the album.', re: /\bB[A-Z]?\s?\d{5,6}\s?-\s?0\d/, credit: /Optimal/, sources: ['myvinyl'] },
      { mark: ['MPO'], name: 'MPO, France', text: 'The letters or a small logo. The two digits after it on recent records match the year of the pressing in our guides.', re: /\bMPO\b/, credit: /MPO/, sources: ['zappa'] },
      { mark: ['-18662-', 'P. USA'], name: 'Pallas, Germany', text: 'A number between two dashes. “P. USA” marks records Pallas pressed for American labels.', re: /(^|\s)-\s?\d{4,5}\s?-|P\.\s?USA/, credit: /Pallas/, sources: ['myvinyl', 'vmp', 'zappa'] },
      { mark: ['16736 1A'], name: 'Record Industry, Netherlands', text: 'Four or five digits, then the cut and the side.', re: /\b\d{5}\s\d[A-D]\b/, credit: /Record Industry/, sources: ['myvinyl'] },
      { mark: ['S-66157'], name: 'Rainbo Records, California', text: 'S and a number. The S is sometimes backwards.', re: /\bS-\d{4,5}\b/, credit: /Rainbo/, sources: ['myvinyl', 'vd-plants'] },
    ],
  },
  {
    id: 'other', title: 'Other marks',
    intro: 'These describe how the record was made, not who made it.',
    marks: [
      { mark: ['DMM'], name: 'Direct Metal Mastering', text: 'The master was cut into copper instead of a soft lacquer. It dates from the early 1980s on, so a DMM copy of a 1970s album is a reissue.', re: /\bDMM\b/, credit: /./, sources: ['matrix'] },
      { mark: ['RE-1', 'RE'], name: 'A revised side', text: 'Often a sign that the side was cut again. The recut can happen before release, so it doesn’t rule out a first pressing.', re: /\bRE-?\d\b/, refs: [['taylor-swift-1989', 'us-2022'], ['taylor-swift-speak-now', 'us-2023'], ['joni-mitchell-blue', 'us-1971'], ['stan-getz-joao-gilberto-getz-gilberto', 'us-stereo-re1']] },
    ],
  },
];

export interface Example { g: Guide; p: Pressing }

/** Guides where the mark appears, one pressing per guide, with different artists first. */
export function examples(m: Mark): Example[] {
  const hits: Example[] = [];
  if (m.refs) {
    for (const [slug, id] of m.refs) {
      const g = guides.find((x) => x.slug === slug);
      const p = g?.pressings.find((x) => x.id === id);
      if (!g || !p) throw new Error(`marks.ts: no pressing ${slug}#${id}`);
      hits.push({ g, p });
    }
  } else if (m.re && m.credit) {
    for (const g of guides) {
      const p = g.pressings.find((x) => x.runout?.some((r) => m.re!.test(r)) && m.credit!.test(`${x.mastering} ${x.plant ?? ''}`));
      if (p) hits.push({ g, p });
    }
  }
  const seen = new Set<string>();
  const first = hits.filter(({ g }) => !seen.has(g.artist) && seen.add(g.artist));
  return [...first, ...hits.filter((h) => !first.includes(h))];
}
