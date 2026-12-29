/* AtelierBalu – interacțiuni site.
   Singura bibliotecă externă este Leaflet (pentru hartă), încărcată doar când se ajunge la hartă. */
(function () {
  'use strict';

  /* Numărul folosit pentru WhatsApp din formular */
  var WHATSAPP = '40767909792';

  /* ---------- meniu mobil ---------- */
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.menu-toggle');
  if (header && toggle) {
    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    header.querySelectorAll('.nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        header.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- mesaj scurt (toast) ---------- */
  var toastEl;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2600);
  }

  /* ---------- limbă (DE / EN vin ulterior) ---------- */
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () {
      var code = b.getAttribute('data-lang');
      if (code === 'ro') return;
      toast(code === 'de' ? 'Die deutsche Version folgt in Kürze.' : 'The English version is coming soon.');
    });
  });

  /* ---------- filtre (Lucrări, Shop) ---------- */
  document.querySelectorAll('[data-filter-group]').forEach(function (group) {
    var target = document.querySelector(group.getAttribute('data-filter-group'));
    var counter = document.querySelector('[data-filter-count]');
    if (!target) return;
    var buttons = group.querySelectorAll('button[data-filter]');
    function apply(value) {
      var shown = 0;
      target.querySelectorAll('[data-cat]').forEach(function (item) {
        var match = value === 'all' || item.getAttribute('data-cat') === value;
        item.hidden = !match;
        if (match) { shown++; item.setAttribute('data-i', shown); } else item.removeAttribute('data-i');
      });
      /* pentru grila fără locuri goale (.tiles--lucrari din style.css) */
      target.setAttribute('data-n', shown);
      [2, 3, 4].forEach(function (k) { target.setAttribute('data-r' + k, shown % k); });
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filter') === value ? 'true' : 'false'); });
      if (counter) counter.textContent = shown + (shown === 1 ? ' proiect' : ' proiecte');
    }
    /* categoria din adresă (ex. lucrari.html#scari) */
    function fromHash() {
      var slug = decodeURIComponent((location.hash || '').replace('#', ''));
      var match = null;
      buttons.forEach(function (b) { if (slug && b.getAttribute('data-slug') === slug) match = b; });
      apply(match ? match.getAttribute('data-filter') : 'all');
    }
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        apply(b.getAttribute('data-filter'));
        var slug = b.getAttribute('data-slug');
        if (slug !== null && window.history && history.replaceState) {
          history.replaceState(null, '', slug ? '#' + slug : location.pathname + location.search);
        }
      });
    });
    window.addEventListener('hashchange', fromHash);
    fromHash();
  });

  /* ---------- galerie proiect ---------- */
  document.querySelectorAll('[data-gallery]').forEach(function (g) {
    var main = g.querySelector('.gallery-main');
    var thumbs = g.querySelectorAll('.thumbs button');
    thumbs.forEach(function (t) {
      t.addEventListener('click', function () {
        var img = t.querySelector('img');
        main.src = img.getAttribute('data-full') || img.src;
        main.alt = t.getAttribute('data-alt') || '';
        thumbs.forEach(function (x) { x.setAttribute('aria-pressed', x === t ? 'true' : 'false'); });
      });
    });
  });

  /* ---------- trimiterea cererilor pe e-mailul atelierului ----------
     Formularele trimit cererea la /api/cerere (fișierul api/cerere.js), care o pune pe e-mail.
     Merge doar pe site-ul publicat; deschis local, rămâne varianta cu WhatsApp. */
  var MAX_ATASAMENTE = 5;
  var MAX_TOTAL = 4000000; /* cât încape într-o cerere, cu fotografii cu tot */

  function citesteFisier(f) {
    return new Promise(function (ok, nu) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1] || ''); };
      r.onerror = nu;
      r.readAsDataURL(f);
    });
  }

  /* fotografiile se micșorează înainte de trimitere, ca să plece repede și de pe telefon */
  function micsoreaza(f, latura, calitate) {
    return new Promise(function (ok, nu) {
      var url = URL.createObjectURL(f);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || 1200, h = img.naturalHeight || 1200;
        var k = Math.min(1, latura / Math.max(w, h));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * k));
        c.height = Math.max(1, Math.round(h * k));
        var x = c.getContext('2d');
        x.fillStyle = '#fff';
        x.fillRect(0, 0, c.width, c.height);
        x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', calitate).split(',')[1] || '');
      };
      img.onerror = function () { URL.revokeObjectURL(url); nu(new Error('imagine')); };
      img.src = url;
    });
  }

  function pregatesteFisiere(lista) {
    var toate = Array.prototype.slice.call(lista || []);
    var bune = [], neatasate = toate.slice(MAX_ATASAMENTE).map(function (f) { return f.name; });
    var loc = MAX_TOTAL;
    function pune(f, nume, tip, continut) {
      if (!continut || continut.length > loc) { neatasate.push(f.name); return; }
      loc -= continut.length;
      bune.push({ nume: nume, tip: tip, continut: continut });
    }
    function original(f) {
      if (f.size * 4 / 3 > loc) { neatasate.push(f.name); return null; }
      return citesteFisier(f).then(function (b) { pune(f, f.name, f.type || 'application/octet-stream', b); });
    }
    return toate.slice(0, MAX_ATASAMENTE).reduce(function (lant, f) {
      return lant.then(function () {
        if (f.type.indexOf('image/') !== 0) return original(f);
        return micsoreaza(f, 1600, 0.8).then(function (b) {
          return b.length > MAX_TOTAL / MAX_ATASAMENTE ? micsoreaza(f, 1200, 0.65) : b;
        }).then(function (b) {
          pune(f, f.name.replace(/\.[^.]+$/, '') + '.jpg', 'image/jpeg', b);
        }, function () { return original(f); });
      }).catch(function () { neatasate.push(f.name); });
    }, Promise.resolve()).then(function () { return { fisiere: bune, neatasate: neatasate }; });
  }

  function trimiteCerere(date) {
    var stop = window.AbortController ? new AbortController() : null;
    var ceas = setTimeout(function () { if (stop) stop.abort(); }, 40000);
    return fetch('/api/cerere', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(date),
      signal: stop ? stop.signal : undefined
    }).then(function (r) {
      return r.ok ? r.json() : { ok: false };
    }).then(function (r) { return !!(r && r.ok); }, function () { return false; })
      .then(function (bine) { clearTimeout(ceas); return bine; });
  }

  /* câmp ascuns, pe care îl completează doar roboții */
  function capcana(f) {
    var c = document.createElement('input');
    c.type = 'text'; c.name = 'site_web'; c.tabIndex = -1; c.autocomplete = 'off';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    f.appendChild(c);
  }

  function asteapta(btn, da) {
    if (!btn) return;
    if (da) { btn.setAttribute('data-text', btn.textContent); btn.textContent = 'Se trimite…'; }
    else { btn.textContent = btn.getAttribute('data-text') || btn.textContent; }
    btn.disabled = da;
  }

  /* Ultimul pas al formularului: titlul și textul depind de ce s-a întâmplat cu e-mailul.
     Textele sunt în pagină: data-trimis (a plecat) și data-netrimis (nu a plecat). */
  function arataRezultat(pas, stare, neatasate) {
    pas.querySelectorAll('[data-trimis]').forEach(function (el) {
      el.textContent = el.getAttribute(stare ? 'data-trimis' : 'data-netrimis');
    });
    var bifa = pas.querySelector('.play');
    if (bifa) bifa.style.display = stare ? '' : 'none';
    var nota = pas.querySelector('[data-neatasate]');
    if (nota) {
      nota.hidden = !(stare && neatasate.length);
      nota.textContent = nota.hidden ? '' : 'Aceste fișiere nu au încăput în e-mail și se pot trimite pe WhatsApp: ' + neatasate.join(', ') + '.';
    }
  }

  /* ---------- formular cerere ofertă (3 pași) ---------- */
  var form = document.querySelector('[data-quote-form]');
  if (form) {
    var steps = form.querySelectorAll('.form-step');
    var label = form.querySelector('[data-step-label]');
    var bars = form.querySelectorAll('.progress .bar i');
    var progress = form.querySelector('.progress');
    var names = ['Piesa', 'Detalii și poze', 'Date de contact'];
    var current = 1;

    function show(n) {
      current = n;
      steps.forEach(function (s) { s.hidden = Number(s.getAttribute('data-step')) !== n; });
      if (progress) progress.hidden = n > 3;
      if (label && n <= 3) label.textContent = 'Pasul ' + n + ' din 3 · ' + names[n - 1];
      bars.forEach(function (b, i) { b.classList.toggle('on', i < n); });
      var top = form.getBoundingClientRect().top + window.scrollY - 100;
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
    }
    form.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { show(Number(b.getAttribute('data-go'))); });
    });

    capcana(form);
    var files = form.querySelector('input[type="file"]');
    var filesInfo = form.querySelector('[data-files-info]');
    if (files && filesInfo) {
      files.addEventListener('change', function () {
        var n = files.files.length;
        if (n > 5) { filesInfo.textContent = 'Maximum 5 imagini. Au fost alese ' + n + '.'; return; }
        filesInfo.textContent = n ? n + (n === 1 ? ' fișier ales' : ' fișiere alese') : 'Până la 5 imagini: spațiul, o schiță, un desen tehnic sau piese de inspirație.';
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = form.querySelector('.form-error');
      var name = form.elements['nume'].value.trim();
      var phone = form.elements['telefon'].value.trim();
      var consent = form.elements['acord'].checked;
      if (!name || !phone || !consent) {
        err.hidden = false;
        err.textContent = 'Numele, telefonul și acordul pentru prelucrarea datelor sunt obligatorii.';
        return;
      }
      err.hidden = true;
      var d = new FormData(form);
      var lines = [
        'Bună ziua! Cerere de ofertă de pe site-ul AtelierBalu:',
        '• Piesă: ' + d.get('piesa'),
        '• Esență: ' + d.get('esenta') + ' · Finisaj: ' + d.get('finisaj'),
        '• Dimensiuni: ' + (d.get('dimensiuni') || '-'),
        '• Localitate: ' + (d.get('localitate') || '-'),
        '• Termen: ' + d.get('termen'),
        '• Detalii: ' + (d.get('detalii') || '-'),
        '• Solicitant: ' + d.get('solicitant'),
        '• Nume: ' + name + ' · Telefon: ' + phone + (d.get('email') ? ' · Email: ' + d.get('email') : '')
      ];
      var wa = form.querySelector('[data-whatsapp]');
      if (wa) wa.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(lines.join('\n'));
      var btn = form.querySelector('button[type="submit"]');
      asteapta(btn, true);
      pregatesteFisiere(files && files.files).then(function (p) {
        return trimiteCerere({
          tip: 'oferta', piesa: d.get('piesa'), nume: name, telefon: phone, email: (d.get('email') || '').trim(),
          acord: consent, site_web: d.get('site_web'), randuri: lines.slice(1), fisiere: p.fisiere, neatasate: p.neatasate
        }).then(function (bine) {
          asteapta(btn, false);
          arataRezultat(form.querySelector('[data-step="4"]'), bine, p.neatasate);
          show(4);
        });
      });
    });
  }

  /* ---------- formular de rezervare (paginile pieselor din Shop) ---------- */
  document.querySelectorAll('[data-reserve-form]').forEach(function (f) {
    var step1 = f.querySelector('[data-reserve-step="1"]');
    var step2 = f.querySelector('[data-reserve-step="2"]');
    var custom = f.querySelector('[data-custom-size]');
    var err = f.querySelector('.form-error');
    capcana(f);
    function alteDimensiuni() { return f.elements['varianta'].value === 'alte'; }
    f.querySelectorAll('input[name="varianta"]').forEach(function (r) {
      r.addEventListener('change', function () {
        if (custom) custom.hidden = !alteDimensiuni();
        if (alteDimensiuni()) f.elements['dimensiuni'].focus();
      });
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = f.elements['nume'].value.trim();
      var phone = f.elements['telefon'].value.trim();
      var dims = f.elements['dimensiuni'].value.trim();
      if (!name || !phone || !f.elements['acord'].checked) {
        err.hidden = false;
        err.textContent = 'Numele, telefonul și acordul pentru prelucrarea datelor sunt obligatorii.';
        return;
      }
      if (alteDimensiuni() && !dims) {
        err.hidden = false;
        err.textContent = 'Lipsesc dimensiunile dorite.';
        f.elements['dimensiuni'].focus();
        return;
      }
      err.hidden = true;
      var priceEl = document.querySelector('.product-price [data-price]');
      var lines = [
        'Bună ziua! Rezervare din Shop-ul AtelierBalu:',
        '• Piesă: ' + f.getAttribute('data-product'),
        '• Preț: ' + (priceEl ? priceEl.textContent.replace(/^Preț\s+/, '') : 'la comandă'),
        '• Dimensiuni: ' + (alteDimensiuni() ? 'alte dimensiuni – ' + dims : 'ca în fotografii (' + f.getAttribute('data-dims') + ')'),
        '• Localitate: ' + (f.elements['localitate'].value.trim() || '-'),
        '• Mesaj: ' + (f.elements['mesaj'].value.trim() || '-'),
        '• Nume: ' + name + ' · Telefon: ' + phone,
        '• Pagina: ' + location.href.split('#')[0]
      ];
      var wa = f.querySelector('[data-whatsapp]');
      if (wa) wa.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(lines.join('\n'));
      var btn = f.querySelector('button[type="submit"]');
      asteapta(btn, true);
      trimiteCerere({
        tip: 'rezervare', piesa: f.getAttribute('data-product'), nume: name, telefon: phone,
        acord: true, site_web: f.elements['site_web'].value, randuri: lines.slice(1)
      }).then(function (bine) {
        asteapta(btn, false);
        arataRezultat(step2, bine, []);
        step1.hidden = true;
        step2.hidden = false;
        var top = f.getBoundingClientRect().top + window.scrollY - 100;
        if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
      });
    });
    var back = f.querySelector('[data-reserve-back]');
    if (back) back.addEventListener('click', function () { step2.hidden = true; step1.hidden = false; });
  });

  /* ---------- formular „anunță-mă" (shop) ---------- */
  document.querySelectorAll('[data-notify]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      toast('Mulțumim. Anunțul vine la deschiderea magazinului.');
      f.reset();
    });
  });

  /* ---------- clipuri (până la încărcarea filmărilor) ---------- */
  document.querySelectorAll('[data-video-soon]').forEach(function (b) {
    b.addEventListener('click', function () { toast('Filmarea din atelier vine în curând.'); });
  });

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- clipuri scurte (assets/video): pornesc singure, fără sunet, doar cât sunt pe ecran ---------- */
  var clips = document.querySelectorAll('video[data-clip]');
  if (clips.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      clips.forEach(function (v) { v.controls = true; });
    } else {
      var clipIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var v = en.target;
          if (en.isIntersecting) {
            var pr = v.play();
            if (pr && pr.catch) pr.catch(function () { v.controls = true; });
          } else {
            v.pause();
          }
        });
      }, { threshold: 0.2 });
      clips.forEach(function (v) { v.muted = true; clipIO.observe(v); });
    }
  }

  /* ---------- mai multe clipuri în același loc (data-clip-set): unul după altul, în buclă ---------- */
  document.querySelectorAll('[data-clip-set]').forEach(function (set) {
    var v = [].slice.call(set.querySelectorAll('video'));
    var cap = set.querySelector('.fig-cap');
    var cur = 0, vizibil = false;
    if (!v.length) return;
    function porneste(x) {
      var pr = x.play();
      if (pr && pr.catch) pr.catch(function (e) { if (e && e.name === 'NotAllowedError') x.controls = true; });
    }
    function arata(k) {
      var vechi = v[cur], nou = v[k];
      cur = k;
      nou.classList.add('is-on', 'is-sus');
      if (cap && nou.getAttribute('data-cap')) cap.textContent = nou.getAttribute('data-cap');
      if (vechi === nou) return;
      vechi.classList.remove('is-sus');
      /* clipul vechi rămâne dedesubt până se vede complet cel nou, apoi se întoarce la început */
      setTimeout(function () { if (v[cur] !== vechi) { vechi.classList.remove('is-on'); vechi.currentTime = 0; } }, 650);
    }
    v.forEach(function (x, k) {
      x.muted = true;
      if (reduceMotion || !('IntersectionObserver' in window)) x.controls = true;
      /* clipul următor se descarcă abia când pornește cel dinainte */
      x.addEventListener('playing', function () {
        if (k !== cur) arata(k);
        v[(k + 1) % v.length].preload = 'auto';
      });
      x.addEventListener('ended', function () {
        var urm = v[(k + 1) % v.length];
        var sursa = urm.querySelector('source');
        if (urm === x || urm.error || (sursa && sursa.getAttribute('data-lipsa'))) urm = x; /* clipul următor lipsește: se reia cel curent */
        porneste(urm);
      });
      var s = x.querySelector('source');
      if (s) s.addEventListener('error', function () {
        s.setAttribute('data-lipsa', '1');
        if (vizibil && v[cur].ended) porneste(v[cur]);
      });
    });
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      vizibil = entries[entries.length - 1].isIntersecting;
      if (vizibil) porneste(v[cur]);
      else v.forEach(function (x) { x.pause(); });
    }, { threshold: 0.2 }).observe(set);
  });

  /* ---------- hero: ramele foto se schimbă pe rând ---------- */
  document.querySelectorAll('[data-rotator]').forEach(function (frame) {
    var imgs = frame.querySelectorAll('.frame__img img');
    var cap = frame.querySelector('[data-caption]');
    if (imgs.length < 2 || (reduceMotion && !frame.querySelector('[data-next]'))) return;
    var cur = 0;
    var interval = Number(frame.getAttribute('data-interval')) || 7000;
    var offset = Number(frame.getAttribute('data-offset')) || 0;
    var busy = false;
    /* data-srcset: aceeași poză pe mai multe mărimi; browserul o ia pe cea potrivită ecranului */
    function pune(img) {
      if (img.getAttribute('data-srcset')) img.srcset = img.getAttribute('data-srcset');
      img.src = img.getAttribute('data-src');
    }
    function ready(img, cb) {
      if (img.getAttribute('src') && img.complete && img.naturalWidth) { cb(true); return; }
      img.addEventListener('load', function () { cb(true); }, { once: true });
      img.addEventListener('error', function () { cb(false); }, { once: true });
      if (!img.getAttribute('src')) pune(img);
    }
    function next() {
      if (busy || document.hidden || !frame.offsetParent) return;
      busy = true;
      var n = (cur + 1) % imgs.length;
      var img = imgs[n];
      ready(img, function (ok) {
        busy = false;
        if (!ok) { cur = n; return; }
        imgs[cur].classList.remove('is-on');
        img.classList.add('is-on');
        cur = n;
        if (cap) {
          cap.style.opacity = '0';
          setTimeout(function () { cap.textContent = img.alt; cap.style.opacity = '1'; }, 350);
        }
        var after = imgs[(n + 1) % imgs.length];
        if (!after.getAttribute('src')) pune(after);
      });
    }
    var timer = reduceMotion ? 0 : setTimeout(function () { next(); timer = setInterval(next, interval); }, interval + offset);
    /* click pe poză: trece la următoarea, iar schimbarea automată o ia de la capăt */
    var btn = frame.querySelector('[data-next]');
    if (btn) btn.addEventListener('click', function () {
      clearTimeout(timer); clearInterval(timer);
      next();
      if (!reduceMotion) timer = setInterval(next, interval);
    });
  });

  /* ---------- tipografie: cum se împart textele pe rânduri ----------
     Se aplică singură pe toate paginile, și pentru textele adăugate mai târziu:
     1. cuvintele scurte (în, la, de, cu, și…), cifrele și numele compuse nu rămân despărțite la capăt de rând;
     2. ultimul cuvânt dintr-un text nu rămâne singur pe rând;
     3. o propoziție nouă începe pe rând nou dacă nu mai are loc lângă cea dinainte. */
  (function () {
    var NB = '\u00A0', MAX = 26; /* cât de lung poate fi un grup legat; la titlurile mari e mai scurt */
    var scurte = /^[(„"]?(a|al|ai|ale|o|un|în|la|de|din|cu|pe|și|să|se|ca|nu|mai|sau|sub|prin|spre|până|după|e|fi|i|am|ați|mi|îi)$/i;
    var numar = /^[(]?[\dØ][\d.,–]*$/;
    var perechi = /^(Uniunii Europene|Pădurea Neagră|județul Gorj|satul Padeș|Startup Nation|utilaje CNC|utilajele CNC|model 3D|modelul 3D|Proiectare 3D|lemn masiv|lemn natur|piese unicat|fața locului|pe CNC)/i;
    function leaga(text, final, max) {
      max = max || MAX;
      /* cuvintele cu cratimă (logo-uri, le-am) nu se rup la cratimă */
      text = text.replace(/([A-Za-zĂÂÎȘȚăâîșț])-(?=[A-Za-zĂÂÎȘȚăâîșț])/g, '$1-\u2060');
      var parti = text.split(/([ \t\r\n]+)/), out = parti[0] || '', lant = out.length;
      /* parti = cuvânt, spațiu, cuvânt, spațiu… */
      var ultim = parti.length - 1;
      var inceput = 0; /* câte cuvinte au trecut de la începutul propoziției */
      for (var k = 2; k < parti.length; k += 2) {
        var a = parti[k - 2], b = parti[k];
        inceput = /[.!?][”"]?$/.test(a) ? 0 : inceput + 1;
        var lipit = a && b && (scurte.test(a) || numar.test(a) || a === '×' || b === '×' || a === 'Ø' || b === '·' ||
          perechi.test(a + ' ' + b) ||
          (k > 2 && inceput > 0 && inceput < 3 && k > 2 * inceput + 1) ||
          (final && k === ultim && parti.length >= 7 && (a + b).length < 24));
        if (lipit && lant + b.length + 1 <= max) { out += NB + b; lant += b.length + 1; }
        else { out += (a === '' && k === 2 ? parti[1] : ' ') + b; lant = b.length; }
      }
      return out;
    }
    var sel = 'h1, h2, h3, p, p > a, li, li > span, dd, figcaption, blockquote, .card-title, .card-meta, .stat span';
    document.querySelectorAll('main, footer').forEach(function (zona) {
      zona.querySelectorAll(sel).forEach(function (el) {
        if (el.closest('form, .map-list, [data-carousel], nav') && !el.closest('.cta-band')) return;
        var max = el.tagName === 'H1' ? 16 : MAX;
        if (!el.children.length) {
          var text = el.textContent.replace(/\s+/g, ' ').trim();
          if (!text) return;
          var prop = text.match(/[^.!?]+[.!?]+[”"]?(?=\s|$)|[^.!?]+$/g) || [text];
          prop = prop.map(function (p) { return p.trim(); }).filter(Boolean);
          if (el.tagName === 'P' && prop.length > 1 && prop.length < 4 && text.length < 260 && prop.join(' ') === text) {
            el.textContent = '';
            prop.forEach(function (p, i) {
              var s = document.createElement('span');
              s.className = 'prop';
              s.textContent = leaga(p, true, max);
              if (i) el.appendChild(document.createTextNode(' '));
              el.appendChild(s);
            });
          } else el.textContent = leaga(text, true, max);
          return;
        }
        Array.prototype.forEach.call(el.childNodes, function (n, i, all) {
          if (n.nodeType === 3 && n.nodeValue.trim()) {
            var m = n.nodeValue.match(/^(\s*)([\s\S]*?)(\s*)$/);
            n.nodeValue = m[1] + leaga(m[2], i === all.length - 1, max) + m[3];
          }
        });
      });
    });
  })();

  /* ---------- recenzii lungi: primele rânduri, apoi „Citește tot” ---------- */
  document.querySelectorAll('.map-reviews .review').forEach(function (rev) {
    var q = rev.querySelector('blockquote');
    if (!q) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'link-arrow review__more';
    b.textContent = 'Citește tot';
    b.setAttribute('aria-expanded', 'false');
    b.hidden = true;
    q.insertAdjacentElement('afterend', b);
    q.classList.add('is-short');
    function check() { if (q.classList.contains('is-short')) b.hidden = q.scrollHeight <= q.clientHeight + 2; }
    b.addEventListener('click', function () {
      var short = q.classList.toggle('is-short');
      b.textContent = short ? 'Citește tot' : 'Mai puțin';
      b.setAttribute('aria-expanded', short ? 'false' : 'true');
    });
    window.addEventListener('resize', check);
    window.addEventListener('load', check);
    check();
  });

  /* ---------- galerie cu imagine mărită ---------- */
  var ICON = {
    close: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"></path></svg>',
    prev: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M15 4l-8 8 8 8"></path></svg>',
    next: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 4l8 8-8 8"></path></svg>'
  };
  document.querySelectorAll('[data-lightbox-group]').forEach(function (group) {
    var items = Array.prototype.slice.call(group.querySelectorAll('button'));
    if (!items.length) return;
    var lb, big, cap, count, link, btnClose, cur = 0, lastFocus = null, touchX = null;
    function build() {
      lb = document.createElement('div');
      lb.className = 'lightbox';
      lb.hidden = true;
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Galerie foto');
      lb.innerHTML = '<img class="lightbox__img" alt="">' +
        '<div class="lightbox__bar"><span data-lb-cap></span><a data-lb-link hidden>Vezi lucrarea</a><span data-lb-count></span></div>' +
        '<button class="lightbox__close" type="button" aria-label="Închide galeria">' + ICON.close + '</button>' +
        '<button class="lightbox__prev" type="button" aria-label="Poza anterioară">' + ICON.prev + '</button>' +
        '<button class="lightbox__next" type="button" aria-label="Poza următoare">' + ICON.next + '</button>';
      document.body.appendChild(lb);
      big = lb.querySelector('.lightbox__img');
      cap = lb.querySelector('[data-lb-cap]');
      count = lb.querySelector('[data-lb-count]');
      link = lb.querySelector('[data-lb-link]');
      btnClose = lb.querySelector('.lightbox__close');
      btnClose.addEventListener('click', close);
      lb.querySelector('.lightbox__prev').addEventListener('click', function () { show(cur - 1); });
      lb.querySelector('.lightbox__next').addEventListener('click', function () { show(cur + 1); });
      lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
      lb.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') show(cur - 1);
        else if (e.key === 'ArrowRight') show(cur + 1);
        else if (e.key === 'Tab') {
          var f = lb.querySelectorAll('button, a[href]:not([hidden])');
          var first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
      lb.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
      lb.addEventListener('touchend', function (e) {
        if (touchX === null) return;
        var dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
        touchX = null;
      });
    }
    function show(n) {
      cur = (n + items.length) % items.length;
      var src = items[cur].querySelector('img');
      big.src = src.getAttribute('data-full') || src.currentSrc || src.src;
      big.alt = src.alt;
      cap.textContent = src.alt;
      count.textContent = (cur + 1) + ' / ' + items.length;
      /* pe prima pagină, fiecare poză are și link spre pagina lucrării */
      var project = items[cur].getAttribute('data-project');
      link.hidden = !project;
      if (project) link.href = project; else link.removeAttribute('href');
    }
    function open(n) {
      if (!lb) build();
      lastFocus = document.activeElement;
      show(n);
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      btnClose.focus();
    }
    function close() {
      lb.hidden = true;
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }
    items.forEach(function (b, i) {
      var img = b.querySelector('img');
      if (img && !b.getAttribute('aria-label')) b.setAttribute('aria-label', 'Mărește poza: ' + img.alt);
      b.addEventListener('click', function () { open(i); });
    });
  });

  /* ---------- harta lucrărilor (Leaflet, încărcat la cerere) ---------- */
  var mapEl = document.querySelector('[data-map]');
  var mapList = document.querySelector('[data-map-list]');
  if (mapEl && mapList) {
    var statusEl = mapEl.querySelector('[data-map-status]');
    var activeId = null, map = null, layer = null, markers = {}, allBounds = null;

    var places = Array.prototype.map.call(mapList.querySelectorAll('button[data-place]'), function (b) {
      var id = b.getAttribute('data-place');
      var rev = document.querySelector('[data-review-for="' + id + '"]');
      var workEl = rev && rev.querySelector('[data-review-work]');
      var p = {
        id: id,
        name: b.textContent.trim(),
        region: b.getAttribute('data-region') || '',
        lat: Number(b.getAttribute('data-lat')),
        lng: Number(b.getAttribute('data-lng')),
        home: b.hasAttribute('data-home'),
        review: rev ? { text: rev.querySelector('blockquote').textContent.trim(), work: workEl ? workEl.textContent.trim() : '' } : null,
        button: b
      };
      var mk = document.createElement('i');
      mk.className = 'mk' + (p.home ? ' mk--home' : p.review ? ' mk--review' : '');
      mk.setAttribute('aria-hidden', 'true');
      b.insertBefore(mk, b.firstChild);
      if (p.review) b.setAttribute('aria-label', p.name + ', cu recenzie');
      return p;
    });
    var byId = {};
    places.forEach(function (p) { byId[p.id] = p; });
    var total = document.querySelector('.map-places__label');
    if (total) total.textContent = 'Toate cele ' + places.length + ' localități';

    function excerpt(text) {
      var t = text.replace(/^[„"]|[”"]$/g, '');
      var parts = t.match(/[^.!?]+[.!?]+/g) || [t];
      var pick = parts.filter(function (x) { return x.trim().length >= 20; })[0] || parts[0];
      pick = pick.trim();
      return pick.length > 110 ? pick.slice(0, 107) + '…' : pick;
    }
    function select(p, fly) {
      activeId = p.id;
      places.forEach(function (x) { x.button.setAttribute('aria-pressed', x.id === p.id ? 'true' : 'false'); });
      document.querySelectorAll('[data-review-for]').forEach(function (f) { f.classList.toggle('is-active', f.getAttribute('data-review-for') === p.id); });
      if (!map) return;
      if (fly) {
        map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 11), { duration: reduceMotion ? 0 : 0.8 });
        map.once('moveend', function () { if (markers[p.id]) markers[p.id].openTooltip(); });
      } else {
        draw();
        if (markers[p.id]) markers[p.id].openTooltip();
      }
    }
    places.forEach(function (p) {
      p.button.setAttribute('aria-pressed', 'false');
      p.button.addEventListener('click', function () {
        /* lista e sub hartă: dacă harta nu se vede întreagă, se urcă la ea */
        if (mapEl.getBoundingClientRect().top < 80) mapEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        select(p, true);
      });
    });
    document.querySelectorAll('[data-show-place]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = byId[b.getAttribute('data-show-place')];
        if (!p) return;
        mapEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: window.innerWidth <= 1080 ? 'start' : 'nearest' });
        setTimeout(function () { select(p, true); }, reduceMotion ? 0 : 450);
      });
    });

    function tipHtml(p) {
      var h = '<strong>' + esc(p.name) + '</strong>';
      if (p.home) h += '<em>Atelierul AtelierBalu</em>';
      if (p.review) h += '<em>„' + esc(excerpt(p.review.text)) + '”</em>';
      return h;
    }
    function draw() {
      if (!map) return;
      layer.clearLayers();
      markers = {};
      var R = 40;
      var pts = places.map(function (p) { return { p: p, pt: map.latLngToLayerPoint([p.lat, p.lng]) }; });
      var used = [];
      var atMax = map.getZoom() >= map.getMaxZoom();
      pts.forEach(function (a, i) {
        if (used[i]) return;
        var group = [a];
        used[i] = true;
        if (!atMax) {
          pts.forEach(function (b, j) {
            if (!used[j] && a.pt.distanceTo(b.pt) < R) { group.push(b); used[j] = true; }
          });
        }
        if (group.length === 1) {
          var p = a.p;
          var cls = 'pin-ab' + (p.home ? ' pin-ab--home' : p.review ? ' pin-ab--review' : '') + (p.id === activeId ? ' is-active' : '');
          var size = p.home ? 22 : 18;
          var m = L.marker([p.lat, p.lng], {
            icon: L.divIcon({ className: '', html: '<span class="' + cls + '"></span>', iconSize: [size, size], iconAnchor: [size / 2, size / 2] }),
            title: p.name, alt: p.name, riseOnHover: true, zIndexOffset: p.home ? 500 : (p.review ? 300 : 0)
          });
          m.bindTooltip(tipHtml(p), { direction: 'top', offset: [0, -10], className: 'map-tip' });
          m.on('click', function () { select(p, false); });
          m.addTo(layer);
          markers[p.id] = m;
        } else {
          var lat = 0, lng = 0, hasHome = false;
          group.forEach(function (g) { lat += g.p.lat; lng += g.p.lng; if (g.p.home) hasHome = true; });
          var names = group.map(function (g) { return esc(g.p.name); }).join(', ');
          var c = L.marker([lat / group.length, lng / group.length], {
            icon: L.divIcon({ className: '', html: '<span class="pin-cluster' + (hasHome ? ' pin-cluster--home' : '') + '">' + group.length + '</span>', iconSize: [38, 38], iconAnchor: [19, 19] }),
            title: group.length + ' lucrări', alt: group.length + ' lucrări', zIndexOffset: 1000
          });
          c.bindTooltip('<strong>' + group.length + ' lucrări</strong><em>' + names + '</em>', { direction: 'top', offset: [0, -16], className: 'map-tip' });
          c.on('click', function () {
            var bb = L.latLngBounds(group.map(function (g) { return [g.p.lat, g.p.lng]; }));
            map.flyToBounds(bb, { padding: [80, 80], maxZoom: 12, duration: reduceMotion ? 0 : 0.8 });
          });
          c.addTo(layer);
        }
      });
    }
    function initMap() {
      if (statusEl) statusEl.remove();
      map = L.map(mapEl, { scrollWheelZoom: false, minZoom: 4, maxZoom: 14, zoomSnap: 0.5 });
      /* Pe site-ul publicat: OpenStreetMap. Deschis direct de pe calculator (file://), OpenStreetMap
         blochează imaginile hărții, așa că pentru previzualizare se folosesc imaginile Esri. */
      var isLocal = location.protocol === 'file:';
      L.tileLayer(isLocal
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}'
        : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: isLocal ? 'Tiles &copy; Esri' : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(map);
      map.attributionControl.setPrefix(false);
      allBounds = L.latLngBounds(places.map(function (p) { return [p.lat, p.lng]; }));
      map.fitBounds(allBounds, { padding: [56, 56] });
      /* zoom cu rotița doar după un click pe hartă, ca pagina să se deruleze normal */
      map.on('click focus', function () { map.scrollWheelZoom.enable(); });
      map.on('mouseout blur', function () { map.scrollWheelZoom.disable(); });
      var Reset = L.Control.extend({
        options: { position: 'topright' },
        onAdd: function () {
          var wrap = L.DomUtil.create('div', 'leaflet-bar');
          var b = L.DomUtil.create('button', 'map-reset', wrap);
          b.type = 'button';
          b.textContent = 'Toată harta';
          L.DomEvent.disableClickPropagation(wrap);
          L.DomEvent.on(b, 'click', function () { map.flyToBounds(allBounds, { padding: [56, 56], duration: reduceMotion ? 0 : 0.8 }); });
          return wrap;
        }
      });
      map.addControl(new Reset());
      layer = L.layerGroup().addTo(map);
      map.on('zoomend', draw);
      draw();
    }
    function loadLeaflet() {
      return new Promise(function (resolve, reject) {
        if (window.L) { resolve(); return; }
        var css = document.createElement('link');
        css.rel = 'stylesheet';
        css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        css.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
        css.crossOrigin = '';
        document.head.appendChild(css);
        var js = document.createElement('script');
        js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        js.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
        js.crossOrigin = '';
        js.onload = resolve;
        js.onerror = reject;
        document.head.appendChild(js);
      });
    }
    function start() {
      loadLeaflet().then(initMap).catch(function () {
        if (statusEl) statusEl.textContent = 'Harta nu s-a putut încărca. Toate localitățile sunt în listă.';
      });
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
      }, { rootMargin: '600px 0px' });
      io.observe(mapEl);
    } else {
      start();
    }
  }

  /* ---------- an curent în footer ---------- */
  document.querySelectorAll('[data-year]').forEach(function (y) { y.textContent = new Date().getFullYear(); });
})();
