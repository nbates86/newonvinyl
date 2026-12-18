import { db, today, type Album } from './data';

/** Albums getting their first ever vinyl pressing: upcoming first (soonest first), then the latest ones. */
export function firstTimeList(): Album[] {
  const t = today();
  const xs = db().albums.filter((a) => a.firstTime);
  const date = (a: Album) => a.comingDate || a.pressings.filter((p) => !p.upcoming).map((p) => p.date).sort()[0] || String(a.firstVinylYear);
  const up = xs.filter((a) => a.status === 'coming').sort((a, b) => date(a).localeCompare(date(b)));
  const out = xs.filter((a) => a.status !== 'coming').sort((a, b) => date(b).localeCompare(date(a)) || b.pop - a.pop);
  return [...up, ...out];
}
/** Albums with a dated pressing coming up, soonest first. */
export function comingList(): Album[] {
  return db().albums.filter((a) => a.comingDate && a.comingDate.length === 10)
    .sort((a, b) => a.comingDate!.localeCompare(b.comingDate!) || b.sitelinks - a.sitelinks);
}
/** Well-known albums never pressed on vinyl, most collected first. */
export function neverList(): Album[] {
  return db().albums.filter((a) => a.status === 'no' && a.kind === 'album')
    .sort((a, b) => b.pop - a.pop || b.sitelinks - a.sitelinks);
}
