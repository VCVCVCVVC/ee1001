// main.js: turns the study site into an app (PWA).
//  1. registers the service worker (sw.js), which keeps the whole site on the device so it opens with no internet
//  2. shows "ثبّت التطبيق" where the browser allows installing
//  3. tells the person when a newer version has been downloaded
(() => {
  const bar = document.createElement('div'); bar.className = 'pwa'; bar.hidden = true; bar.setAttribute('role', 'status');
  bar.innerHTML = '<span></span><button class="btn" type="button"></button><button class="btn line" type="button">لاحقاً</button>'; document.body.append(bar);
  const [text, yes, no] = bar.children; let act = null;
  const ask = (t, b, f) => { text.textContent = t; yes.textContent = b; act = f; bar.hidden = false; };
  yes.addEventListener('click', () => { bar.hidden = true; act?.(); });
  no.addEventListener('click', () => { bar.hidden = true; try { sessionStorage.setItem('pwa-later', '1'); } catch {} });
  const later = () => { try { return sessionStorage.getItem('pwa-later') === '1'; } catch { return false; } };

  // the browser says the app can be installed: offer it with our own button
  let prompt = null;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); prompt = e;
    if (!later()) ask('ثبّت الموقع كتطبيق، ويشتغل معك بدون نت.', 'ثبّت التطبيق', async () => { const p = prompt; prompt = null; await p.prompt(); });
  });
  addEventListener('appinstalled', () => { bar.hidden = true; prompt = null; });

  if (!('serviceWorker' in navigator)) return;
  const had = !!navigator.serviceWorker.controller; let reloading = false; // the first visit has no old version to replace
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading) { reloading = true; location.reload(); } });
  const ready = (w) => { if (w && had) ask('نزلت نسخة جديدة من الموقع.', 'حدّث الآن', () => w.postMessage('activate')); };
  addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js', { scope: './' });
      if (reg.waiting) ready(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') ready(reg.waiting || w); }); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); }); // look for a new version when the person comes back
    } catch (e) { console.warn('service worker:', e.message); }
  });
})();
