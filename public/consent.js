/* Video Theatre — cookies consent + Meta Pixel + events. The same file is on all 4 sites
   (athinaiontheater.gr, panorama.com.gr, videotheatre.gr, jv200.gr); each site sets its own options on the tag:
     <script src="/consent.js" defer data-lang="el" data-pixel="123…" data-policy="/cookies"
             data-schools="^/(scholeia|en/schools)"></script>
   · Categories: necessary (always), statistics, marketing. The choice is kept in localStorage «vt_cookie_consent».
   · Marketing = Meta Pixel (later also Google Ads, TikTok… — add them in loadMarketing()). Nothing loads before «yes».
   · Statistics: Umami needs no cookies and runs regardless. Google Analytics (data-ga="G-…") loads only with «yes».
   · Events: pages push to window.vtq — vtq.push(['Lead', {…}]) — and they are sent only if marketing is accepted.
     Automatic: tickets links (More.com…) → InitiateCheckout, tel:/mailto: → Contact, <meta name="vt-view"> → ViewContent.
   · Any element with [data-cookie-settings] opens the settings again (footer link). */
(() => {
  if (window.vtConsent) return;
  const tag = document.currentScript || document.querySelector('script[src*="consent.js"]');
  const opt = (k, d = '') => (tag && tag.dataset[k]) || d;
  const lang = opt('lang', document.documentElement.lang === 'en' ? 'en' : 'el');
  const KEY = 'vt_cookie_consent', VERSION = 1;
  const T = lang === 'en' ? {
    title: 'Cookies', text: 'We use cookies to make the website work, for statistics and to show you relevant content and ads. You can accept all of them, keep only the necessary ones or choose.',
    policy: 'Cookie policy', settings: 'Settings', necessaryOnly: 'Necessary only', acceptAll: 'Accept all', save: 'Save choices', close: 'Close',
    sTitle: 'Cookie settings', always: 'Always on',
    cats: { necessary: ['Necessary', 'They make the website work (e.g. basket, language, this choice). Always on.'], statistics: ['Statistics', 'They show us how the website is used, so that we can improve it.'], marketing: ['Marketing', 'For ads and relevant content on other websites and social media.'] },
  } : {
    title: 'Cookies', text: 'Χρησιμοποιούμε cookies για να λειτουργεί σωστά ο ιστότοπος, για στατιστικά και για να σας δείχνουμε σχετικό περιεχόμενο και διαφημίσεις. Μπορείτε να τα αποδεχτείτε όλα, να κρατήσετε μόνο τα απαραίτητα ή να επιλέξετε.',
    policy: 'Πολιτική cookies', settings: 'Ρυθμίσεις', necessaryOnly: 'Μόνο απαραίτητα', acceptAll: 'Αποδοχή όλων', save: 'Αποθήκευση επιλογών', close: 'Κλείσιμο',
    sTitle: 'Ρυθμίσεις cookies', always: 'Πάντα',
    cats: { necessary: ['Απαραίτητα', 'Για να λειτουργεί ο ιστότοπος (π.χ. καλάθι, γλώσσα, αυτή η επιλογή). Πάντα ενεργά.'], statistics: ['Στατιστικά', 'Μας δείχνουν πώς χρησιμοποιείται ο ιστότοπος, ώστε να τον βελτιώνουμε.'], marketing: ['Marketing', 'Για διαφημίσεις και σχετικό περιεχόμενο σε άλλους ιστότοπους και social media.'] },
  };

  const read = () => { try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); return c && c.v === VERSION ? c : null; } catch { return null; } };
  const write = (c) => { try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, statistics: !!c.statistics, marketing: !!c.marketing, at: new Date().toISOString() })); } catch {} };
  let consent = read();

  // ---------- Marketing tools ----------
  let pixelOn = false;
  function loadMarketing() {
    const id = opt('pixel');
    if (id && !pixelOn) {
      /* Meta Pixel base code (as given by Events Manager) */
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', id);
      window.fbq('track', 'PageView');
      pixelOn = true;
      const view = document.querySelector('meta[name="vt-view"]');
      if (view) { try { window.fbq('track', 'ViewContent', JSON.parse(view.content)); } catch (e) { console.warn('[consent] vt-view', e); } }
      flush();
    }
  }
  // ---------- Statistics tools ----------
  let gaOn = false;
  function loadStatistics() {
    const ga = opt('ga');
    if (ga && !gaOn) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date()); window.gtag('config', ga);
      document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga) }));
      gaOn = true;
    }
  }
  // ---------- Events ----------
  const queue = Array.isArray(window.vtq) ? window.vtq.slice() : [];
  function send(name, params) { if (pixelOn && window.fbq) window.fbq('track', name, params || {}); }
  function flush() { while (queue.length) { const [n, p] = queue.shift(); send(n, p); } }
  window.vtq = { push: (item) => { if (pixelOn) send(item[0], item[1]); else if (!consent) queue.push(item); } };
  const titleNear = (a) => {
    const own = a.dataset.title || a.closest('[data-title]')?.dataset.title;
    if (own) return own;
    const box = a.closest('article, li, .card, .progItem, section');
    const h = box && box.querySelector('h1, h2, h3');
    return ((h || document.querySelector('h1'))?.textContent || document.title).trim().replace(/\s+/g, ' ').slice(0, 120);
  };
  const schools = opt('schools') ? new RegExp(opt('schools')) : null;
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '', text = (a.textContent || '').trim();
    if (/more\.com|viva\.gr|ticketservices|eventora/i.test(href) || (/εισιτ|ticket/i.test(text) && /^https?:/i.test(href))) send('InitiateCheckout', { content_name: titleNear(a) });
    else if (/^tel:/i.test(href)) send('Contact', { content_category: (schools && schools.test(location.pathname)) ? 'scholeia_phone' : 'phone' });
    else if (/^mailto:/i.test(href)) send('Contact', { content_category: (schools && schools.test(location.pathname)) ? 'scholeia_email' : 'email' });
  }, true);

  // ---------- Banner + settings ----------
  const css = `
.vtc{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:1120px;margin:0 auto;background:#161616;color:#ddd;border:1px solid #333;box-shadow:0 10px 40px rgba(0,0,0,.45);padding:18px 20px;display:flex;gap:18px;align-items:center;flex-wrap:wrap;font-family:inherit;font-size:14px;line-height:1.55}
.vtc p{margin:0}.vtc .vtc-t{color:#fff;font-weight:600;margin:0 0 4px}.vtc .vtc-x{flex:1 1 320px;min-width:0}.vtc a{color:#fff;text-decoration:underline}
.vtc-b{display:flex;gap:8px;flex-wrap:wrap}.vtc button,.vtd button{font:inherit;font-size:13px;letter-spacing:.02em;padding:10px 14px;border:1px solid #555;background:transparent;color:#eee;cursor:pointer;border-radius:0}
.vtc button.vtc-y,.vtd button.vtc-y{background:#fff;color:#000;border-color:#fff;font-weight:600}.vtc button:hover,.vtd button:hover{border-color:#bbb}
.vtd{border:1px solid #333;background:#161616;color:#ddd;padding:22px;max-width:480px;width:calc(100% - 32px);font-family:inherit;font-size:14px;line-height:1.5}
.vtd::backdrop{background:rgba(0,0,0,.6)}.vtd h2{margin:0 0 14px;color:#fff;font-size:18px;font-weight:600}
.vtd .vtd-r{display:flex;gap:14px;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #2a2a2a}.vtd .vtd-r:last-of-type{border-bottom:0}
.vtd .vtd-n{color:#fff;margin:0}.vtd .vtd-d{color:#999;font-size:13px;margin:2px 0 0}.vtd .vtd-a{color:#999;font-size:12px;white-space:nowrap}
.vtd input[type=checkbox]{appearance:none;width:40px;height:22px;border-radius:11px;background:#444;position:relative;cursor:pointer;flex:none;margin:0}
.vtd input[type=checkbox]::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s}
.vtd input[type=checkbox]:checked{background:#2f9e6b}.vtd input[type=checkbox]:checked::after{left:21px}
.vtd .vtd-f{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:16px}
@media(max-width:640px){.vtc{left:8px;right:8px;bottom:8px;padding:14px}.vtc-b{width:100%}.vtc-b button{flex:1 1 auto}}`;
  const el = (t, a = {}, ...kids) => { const n = document.createElement(t); for (const [k, v] of Object.entries(a)) { if (k === 'text') n.textContent = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); } for (const k of kids) if (k) n.append(k); return n; };
  let bar = null, dialog = null;
  function choose(c) {
    const had = consent && consent.marketing, hadStats = consent && consent.statistics;
    consent = { statistics: !!c.statistics, marketing: !!c.marketing };
    write(consent);
    bar && bar.remove(); bar = null;
    if (dialog && dialog.open) dialog.close();
    if (consent.statistics) loadStatistics(); else if (hadStats && gaOn) return location.reload();
    if (consent.marketing) loadMarketing(); else { queue.length = 0; if (had && pixelOn) location.reload(); }
  }
  function settings() {
    if (!dialog) {
      const box = (key, on) => el('input', { type: 'checkbox', 'aria-label': T.cats[key][0], ...(on ? { checked: '' } : {}) });
      const st = box('statistics', consent?.statistics), mk = box('marketing', consent?.marketing);
      const row = (key, ctl) => el('div', { class: 'vtd-r' }, el('div', {}, el('p', { class: 'vtd-n', text: T.cats[key][0] }), el('p', { class: 'vtd-d', text: T.cats[key][1] })), ctl);
      dialog = el('dialog', { class: 'vtd', 'aria-label': T.sTitle },
        el('h2', { text: T.sTitle }),
        row('necessary', el('span', { class: 'vtd-a', text: T.always })), row('statistics', st), row('marketing', mk),
        el('div', { class: 'vtd-f' },
          el('button', { type: 'button', text: T.save, onclick: () => choose({ statistics: st.checked, marketing: mk.checked }) }),
          el('button', { type: 'button', class: 'vtc-y', text: T.acceptAll, onclick: () => choose({ statistics: true, marketing: true }) })));
      document.body.append(dialog);
    } else {
      const [st, mk] = dialog.querySelectorAll('input'); st.checked = !!consent?.statistics; mk.checked = !!consent?.marketing;
    }
    dialog.showModal();
  }
  function banner() {
    bar = el('div', { class: 'vtc', role: 'region', 'aria-label': T.title },
      el('div', { class: 'vtc-x' }, el('p', { class: 'vtc-t', text: T.title }),
        el('p', {}, T.text + ' ', el('a', { href: opt('policy', lang === 'en' ? '/en/cookies' : '/cookies'), text: T.policy }))),
      el('div', { class: 'vtc-b' },
        el('button', { type: 'button', text: T.settings, onclick: settings }),
        el('button', { type: 'button', text: T.necessaryOnly, onclick: () => choose({ statistics: false, marketing: false }) }),
        el('button', { type: 'button', class: 'vtc-y', text: T.acceptAll, onclick: () => choose({ statistics: true, marketing: true }) })));
    document.body.append(bar);
  }
  function start() {
    document.head.append(el('style', { text: css }));
    document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-cookie-settings]')) { e.preventDefault(); settings(); } });
    if (!consent) banner(); else { if (consent.statistics) loadStatistics(); if (consent.marketing) loadMarketing(); }
  }
  window.vtConsent = { open: settings, get: () => consent };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
