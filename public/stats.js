// New On Vinyl's own visitor stats: one anonymous count per page view, and one per
// click on a link to a shop or another site. Sent to our own server (worker/index.js).
// Nothing is stored in your browser: no cookies, no local storage.
(() => {
  try {
    if (navigator.webdriver || location.hostname === 'localhost') return;
    if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return; // respect the browser's privacy signals
    const send = (url, data) => {
      const body = JSON.stringify(data);
      if (!(navigator.sendBeacon && navigator.sendBeacon(url, body))) fetch(url, { method: 'POST', body, keepalive: true }).catch(() => {});
    };
    const q = new URLSearchParams(location.search);
    send('/api/hit', { p: location.pathname, r: document.referrer, u: q.get('utm_source') || q.get('ref') || '' });
    const seen = new WeakSet();
    const onClick = (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.host === location.host || !/^https?:/.test(a.protocol)) return;
      if (e.type === 'auxclick' && e.button !== 1) return;
      if (seen.has(a)) return; // one count per link per page, so a double click counts once
      seen.add(a);
      send('/api/click', { p: location.pathname, h: a.href, s: a.dataset.shop || '', x: a.dataset.pressing || '', w: a.dataset.spot || '' });
    };
    document.addEventListener('click', onClick, true);
    document.addEventListener('auxclick', onClick, true);
  } catch (_) { /* stats must never break the page */ }
})();
