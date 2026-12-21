// Days are counted in the site owner's time zone, so "today" in the stats matches Neil's day.
export const TZ = 'America/Chicago';
export const dayOf = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ });
