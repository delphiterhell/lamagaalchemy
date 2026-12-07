/* =============================================
   LA MAGA ALCHEMY — script.js
   ============================================= */

/* --- Helpers condivisi --- */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* Date da Decap CMS in formato "YYYY-MM-DD". Una data di fine è
   facoltativa: se manca (o non è successiva all'inizio) l'evento è
   di un solo giorno. */
function parseIsoDate(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(str || ''));
  return m ? { anno: +m[1], mese: +m[2], giorno: +m[3], iso: m[0] } : null;
}

function dateRange(inizio, fine) {
  const da = parseIsoDate(inizio);
  const a = parseIsoDate(fine);
  return { da, a: da && a && a.iso > da.iso ? a : null };
}

const MESI_ESTESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

// Es: "12 luglio 2026", "12–14 luglio 2026", "30 luglio – 2 agosto 2026"
function formatDateRange(inizio, fine) {
  const { da, a } = dateRange(inizio, fine);
  if (!da) return '';
  const mese = d => MESI_ESTESI[d.mese - 1];
  if (!a) return `${da.giorno} ${mese(da)} ${da.anno}`;
  if (da.anno !== a.anno) return `${da.giorno} ${mese(da)} ${da.anno} – ${a.giorno} ${mese(a)} ${a.anno}`;
  if (da.mese !== a.mese) return `${da.giorno} ${mese(da)} – ${a.giorno} ${mese(a)} ${a.anno}`;
  return `${da.giorno}–${a.giorno} ${mese(da)} ${da.anno}`;
}

/* Le foto vengono servite tramite Netlify Image CDN
   (/.netlify/images?url=...) così Magalì può caricare foto pesanti
   dal telefono senza doverle ridimensionare a mano. */
function productImageUrl(foto) {
  const path = foto.startsWith('/') ? foto : `/${foto}`;
  return `/.netlify/images?url=${encodeURIComponent(path)}&w=600&q=75`;
}

/* --- Reveal on scroll (Intersection Observer) ---
   Condiviso: usato sia per gli elementi statici sia per le card
   generate dinamicamente da Collezioni ed Eventi. */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
);

function observeReveal(root) {
  (root || document).querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
}

/* --- Header: cambia stile allo scroll --- */
(function () {
  const header = document.getElementById('header');
  function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 60);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

/* --- Hamburger menu mobile --- */
(function () {
  const btn = document.getElementById('hamburger');
  const nav = document.getElementById('nav');
  if (!btn || !nav) return;

  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
  });

  // Chiude menu al click su un link
  nav.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      btn.classList.remove('open');
      btn.setAttribute('aria-expanded', false);
    });
  });
})();

/* --- Attiva le animazioni reveal sugli elementi statici --- */
observeReveal();

/* --- Tabs collezioni ---
   Event delegation: le schede vengono generate dinamicamente
   dalle categorie del CMS (vedi sezione Collezioni più sotto). */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.tab-btn');
  if (!btn) return;
  const target = btn.dataset.tab;

  document.querySelectorAll('.tab-btn').forEach(t => t.classList.toggle('active', t === btn));
  document.querySelectorAll('.collezione-group').forEach(g => {
    g.classList.toggle('active', g.dataset.group === target);
  });
});

/* --- Lightbox prodotto: apre immagine + descrizione al click ---
   Usa event delegation così funziona anche con le card
   generate dinamicamente dalle Collezioni. */
(function () {
  const lightbox = document.getElementById('product-lightbox');
  if (!lightbox) return;

  const media = document.getElementById('lightbox-media');
  const nameEl = document.getElementById('lightbox-name');
  const descEl = document.getElementById('lightbox-desc');
  const tagEl = document.getElementById('lightbox-tag');
  let lastFocused = null;
  let galleryFoto = [];
  let galleryIndex = 0;
  let galleryPh = '';
  let galleryAlt = '';

  function renderGallery() {
    if (!galleryFoto.length) {
      media.innerHTML = galleryPh;
      return;
    }
    const arrows = galleryFoto.length > 1
      ? `<button type="button" class="product-lightbox-nav product-lightbox-nav--prev" data-gallery-prev aria-label="Foto precedente">‹</button>
         <button type="button" class="product-lightbox-nav product-lightbox-nav--next" data-gallery-next aria-label="Foto successiva">›</button>
         <div class="product-lightbox-dots">
           ${galleryFoto.map((_, i) => `<span class="product-lightbox-dot${i === galleryIndex ? ' active' : ''}"></span>`).join('')}
         </div>`
      : '';
    media.innerHTML = `<img src="${productImageUrl(galleryFoto[galleryIndex])}" alt="${galleryAlt}" />${arrows}`;
  }

  function open(card) {
    const name = card.querySelector('.product-name');
    const desc = card.querySelector('.product-desc');
    const tag = card.querySelector('.product-tag');
    const ph = card.querySelector('.product-ph');

    let foto = [];
    try { foto = JSON.parse(card.getAttribute('data-foto') || '[]'); } catch (e) { foto = []; }

    galleryFoto = Array.isArray(foto) ? foto : [];
    galleryIndex = 0;
    galleryPh = ph ? ph.outerHTML : '';
    galleryAlt = name ? escHtml(name.textContent.trim()) : '';
    renderGallery();

    nameEl.textContent = name ? name.textContent.trim() : '';
    descEl.textContent = desc ? desc.textContent.trim() : '';
    tagEl.textContent = tag ? tag.textContent.trim() : '';
    tagEl.style.display = tag ? '' : 'none';

    lastFocused = document.activeElement;
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    lightbox.querySelector('.product-lightbox-close').focus();
  }

  function close() {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  }

  function showPrev() {
    if (galleryFoto.length < 2) return;
    galleryIndex = (galleryIndex - 1 + galleryFoto.length) % galleryFoto.length;
    renderGallery();
  }

  function showNext() {
    if (galleryFoto.length < 2) return;
    galleryIndex = (galleryIndex + 1) % galleryFoto.length;
    renderGallery();
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-gallery-prev]')) { showPrev(); return; }
    if (e.target.closest('[data-gallery-next]')) { showNext(); return; }
    const card = e.target.closest('.product-card');
    if (card) open(card);
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('open')) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.product-card');
      if (card) { e.preventDefault(); open(card); }
      return;
    }
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'ArrowLeft') { showPrev(); return; }
    if (e.key === 'ArrowRight') { showNext(); }
  });

  lightbox.querySelectorAll('[data-lightbox-close]').forEach(el => {
    el.addEventListener('click', close);
  });
})();

/* --- Smooth scroll per i link interni --- */
(function () {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      const offset = 80;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
})();

/* --- Form contatti (gestione base) --- */
(function () {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    const btn = form.querySelector('[type="submit"]');
    const success = document.getElementById('form-success');

    btn.disabled = true;
    btn.textContent = 'Invio in corso…';

    fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString()
    })
      .then(() => {
        form.reset();
        if (success) {
          success.style.display = 'block';
          setTimeout(() => { success.style.display = 'none'; }, 5000);
        }
      })
      .catch(() => {
        alert('Errore nell\'invio del messaggio. Riprova, oppure scrivimi direttamente a lamaga.alchemy@gmail.com.');
      })
      .finally(() => {
        btn.disabled = false;
        btn.textContent = 'Invia messaggio';
      });
  });
})();

/* --- Active nav link in base alla sezione visibile --- */
(function () {
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link[href^="#"]');
  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach(link => {
          link.classList.toggle('nav-link--active', link.getAttribute('href') === `#${id}`);
        });
      });
    },
    { threshold: 0.35 }
  );

  sections.forEach(s => observer.observe(s));
})();


/* ================================================================
   COLLEZIONI — alimentate da Decap CMS (content/collezioni.json)
   ================================================================
   Magalì gestisce i pezzi dal pannello /admin senza toccare il
   codice. Qui leggiamo il JSON e generiamo le card riusando
   esattamente lo stesso markup/classi CSS di prima.

   Le foto vengono servite tramite Netlify Image CDN
   (/.netlify/images?url=...) così Magalì può caricare foto pesanti
   dal telefono senza doverle ridimensionare a mano.
   ================================================================ */
(function () {
  const tabsEl = document.querySelector('[data-collezioni-tabs]');
  const groupsEl = document.querySelector('[data-collezioni-groups]');
  if (!tabsEl || !groupsEl) return;

  // Pezzi la cui categoria non esiste più (es. eliminata dal CMS)
  // finiscono qui invece di sparire dal sito.
  const ALTRO = { codice: '__altre', nome: 'Altre creazioni' };

  function fetchJson(url) {
    return fetch(url).then(r => {
      if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
      return r.json();
    });
  }

  function renderProductCard(pezzo, index, tagLabel) {
    const delay = index > 0 ? ` reveal-delay-${Math.min(index, 3)}` : '';
    const nome = pezzo.nome || '';
    const descrizione = pezzo.descrizione || '';
    const foto = Array.isArray(pezzo.foto) ? pezzo.foto.filter(Boolean) : (pezzo.foto ? [pezzo.foto] : []);

    const media = foto.length
      ? `<img src="${productImageUrl(foto[0])}" alt="${escHtml(nome)}" class="product-img" loading="lazy" />`
      : `<div class="product-ph product-ph--${(index % 6) + 1}" aria-label="Foto prodotto in arrivo">
           <span class="product-ph-label">inserisci foto</span>
         </div>`;

    return `
      <article class="product-card reveal${delay}" tabindex="0" role="button" data-foto="${escHtml(JSON.stringify(foto))}">
        <div class="product-img-wrap">
          ${media}
          <div class="product-overlay" aria-hidden="true">
            <span class="product-overlay-icon">✦</span>
          </div>
        </div>
        <div class="product-info">
          <h3 class="product-name">${escHtml(nome)}</h3>
          <p class="product-desc">${escHtml(descrizione)}</p>
          <span class="product-tag">${escHtml(tagLabel)}</span>
        </div>
      </article>`;
  }

  Promise.all([fetchJson('/content/categorie.json'), fetchJson('/content/collezioni.json')])
    .then(([catData, data]) => {
      const pezzi = Array.isArray(data.pezzi) ? data.pezzi : [];

      // Categorie valide e senza doppioni, nell'ordine scelto nel CMS
      const visti = new Set();
      const categorie = (Array.isArray(catData.categorie) ? catData.categorie : [])
        .map(c => ({ codice: String(c.codice || '').trim(), nome: String(c.nome || '').trim() }))
        .filter(c => c.codice && !visti.has(c.codice) && visti.add(c.codice))
        .map(c => ({ ...c, nome: c.nome || c.codice }));

      const orfani = pezzi.filter(p => !visti.has(p.categoria));
      if (orfani.length) categorie.push(ALTRO);

      tabsEl.innerHTML = categorie
        .map((c, i) => `<button class="tab-btn${i === 0 ? ' active' : ''}" data-tab="${escHtml(c.codice)}">${escHtml(c.nome)}</button>`)
        .join('');

      groupsEl.innerHTML = categorie
        .map((c, i) => {
          const items = c === ALTRO ? orfani : pezzi.filter(p => p.categoria === c.codice);
          const grid = items.length
            ? items.map((pezzo, j) => renderProductCard(pezzo, j, c.nome)).join('')
            : '<p class="eventi-empty">Presto nuovi pezzi in questa collezione!</p>';
          return `
            <div class="collezione-group${i === 0 ? ' active' : ''}" data-group="${escHtml(c.codice)}">
              <div class="products-grid">${grid}</div>
            </div>`;
        })
        .join('');

      observeReveal(groupsEl);
    })
    .catch(err => {
      console.error('[Collezioni] errore:', err.message);
      groupsEl.querySelectorAll('.products-grid').forEach(grid => {
        grid.innerHTML = '<p class="eventi-empty">Impossibile caricare la collezione al momento.</p>';
      });
    });
})();


/* ================================================================
   WORKSHOP — alimentati da Decap CMS (content/workshop.json)
   ================================================================
   Magalì gestisce i corsi dal pannello /admin senza toccare il
   codice. Riusiamo lo stesso markup/classi delle card workshop.
   ================================================================ */
(function () {
  const grid = document.getElementById('workshop-grid');
  const introEl = document.getElementById('workshop-intro');
  if (!grid) return;

  function renderWorkshopCard(corso, index) {
    const delay = index > 0 ? ` reveal-delay-${Math.min(index, 3)}` : '';
    const icona = corso.icona || 'fire';
    const dataStr = formatDateRange(corso.data, corso.data_fine);

    return `
      <article class="workshop-card reveal${delay}">
        <div class="workshop-icon" aria-hidden="true">
          <svg viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.2"><use href="#sym-${escHtml(icona)}"/></svg>
        </div>
        <h3 class="workshop-title">${escHtml(corso.nome || '')}</h3>
        <p class="workshop-desc">
          ${escHtml(corso.descrizione || '')}
        </p>
        <div class="workshop-meta">
          ${dataStr ? `
          <span class="workshop-meta-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
            ${escHtml(dataStr)}
          </span>` : ''}
          <span class="workshop-meta-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            ${escHtml(corso.durata || '')}
          </span>
          <span class="workshop-meta-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            ${escHtml(corso.posti || '')}
          </span>
          <span class="workshop-meta-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
            ${escHtml(corso.livello || '')}
          </span>
        </div>
        <a href="#contatti" class="btn-outline">Prenota il tuo posto</a>
      </article>`;
  }

  fetch('/content/workshop.json')
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then(data => {
      if (introEl && data.intro) introEl.textContent = data.intro;

      const corsi = Array.isArray(data.corsi) ? data.corsi : [];

      if (!corsi.length) {
        grid.innerHTML = `
          <article class="workshop-card">
            <h3 class="workshop-title">Nuovi workshop in arrivo</h3>
            <p class="workshop-desc">
              Sto preparando nuovi laboratori: torna a trovarmi presto per scoprirli!
            </p>
          </article>`;
        return;
      }

      grid.innerHTML = corsi.map((corso, i) => renderWorkshopCard(corso, i)).join('');
      observeReveal(grid);
    })
    .catch(err => {
      console.error('[Workshop] errore:', err.message);
      grid.innerHTML = '<p class="eventi-empty">Impossibile caricare i workshop al momento.</p>';
    });
})();


/* ================================================================
   MERCATINI & EVENTI — alimentati da Decap CMS (content/eventi.json)
   ================================================================
   Magalì gestisce gli eventi dal pannello /admin senza toccare il
   codice. Il prossimo evento futuro riceve automaticamente
   l'etichetta "Prossimo".
   ================================================================ */
(function () {
  const MESI = ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'];

  const container = document.getElementById('eventi-container');
  if (!container) return;

  container.innerHTML = '<p class="eventi-loading">Caricamento eventi…</p>';

  fetch('/content/eventi.json')
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then(data => {
      const eventi = Array.isArray(data.eventi) ? data.eventi : [];

      if (!eventi.length) {
        container.innerHTML = renderEmpty('Nessun evento in programma al momento.<br>Seguimi su Instagram per aggiornamenti!');
        return;
      }

      // Ordina cronologicamente
      const sorted = [...eventi].sort((a, b) => String(a.data).localeCompare(String(b.data)));

      // Il primo evento con data >= oggi è il "Prossimo"
      const todayStr = new Date().toISOString().slice(0, 10);
      // (per gli eventi di più giorni conta la data di fine: se è in corso resta il "Prossimo")
      const prossimo = sorted.find(ev => {
        const { da, a } = dateRange(ev.data, ev.data_fine);
        const ultimo = a || da;
        return ultimo && ultimo.iso >= todayStr;
      });

      container.innerHTML = sorted.map((ev, i) => {
        const { da, a } = dateRange(ev.data, ev.data_fine);
        const abbr = d => MESI[d.mese - 1];
        let giorni = '', meseLabel = '';
        if (da && !a) {
          giorni = da.giorno;
          meseLabel = `${abbr(da)} ${da.anno}`;
        } else if (da && a) {
          giorni = `${da.giorno}–${a.giorno}`;
          if (da.anno !== a.anno) meseLabel = `${abbr(da)} ${da.anno} – ${abbr(a)} ${a.anno}`;
          else if (da.mese !== a.mese) meseLabel = `${abbr(da)} – ${abbr(a)} ${a.anno}`;
          else meseLabel = `${abbr(da)} ${da.anno}`;
        }
        const delay = i > 0 ? ` reveal-delay-${Math.min(i, 3)}` : '';
        const isProssimo = prossimo && ev === prossimo;

        return `
          <article class="evento-card reveal${delay}">
            <div class="evento-date">${giorni}</div>
            <span class="evento-month">${meseLabel}</span>
            ${isProssimo ? '<div class="evento-badge">Prossimo</div>' : ''}
            <h3 class="evento-nome">${escHtml(ev.nome || '')}</h3>
            ${ev.luogo ? `
            <p class="evento-luogo">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
                <circle cx="12" cy="9" r="2.5"/>
              </svg>
              ${escHtml(ev.luogo)}
            </p>` : ''}
            ${ev.note ? `<p class="evento-desc">${escHtml(ev.note)}</p>` : ''}
          </article>`;
      }).join('');

      observeReveal(container);
    })
    .catch(err => {
      console.error('[Eventi] errore:', err.message);
      container.innerHTML = renderEmpty('Impossibile caricare gli eventi.<br>Riprova più tardi o visita il profilo Instagram.');
    });

  function renderEmpty(msg) {
    return `<p class="eventi-empty">${msg}</p>`;
  }
})();
