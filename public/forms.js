// Sends the reader forms without leaving the page. Without this script the forms still work as plain posts.
(() => {
  // Links from a guide carry ?guide=<slug>, so the right one is already chosen.
  const guide = new URLSearchParams(location.search).get('guide');
  const select = document.querySelector('form[data-form] select[name="guide"]');
  if (guide && select && [...select.options].some((o) => o.value === guide)) select.value = guide;

  document.querySelectorAll('form[data-form]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      const status = form.querySelector('.f-status');
      button.disabled = true;
      status.className = 'f-status';
      status.textContent = 'Sending…';
      let ok = false, message = "We couldn't reach the site. Check your connection and try again.";
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { accept: 'application/json' } });
        ({ ok, message } = await res.json());
      } catch (_) { /* keep the message above */ }
      button.disabled = false;
      status.textContent = message;
      status.classList.add(ok ? 'is-ok' : 'is-bad');
      if (ok) form.reset();
    });
  });
})();
