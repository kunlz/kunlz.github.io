/* ==========================================================================
   Kun Zhang · Academic Personal Homepage — Instant Tab-View Logic
   ========================================================================== */
(function () {
  const pubs = Array.isArray(window.PUBLICATIONS) ? window.PUBLICATIONS : [];
  const validTabs = ['about', 'research', 'publications', 'talks', 'data', 'cv', 'honors'];

  const state = {
    tab: 'about',
    filter: 'all',
    query: '',
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlightAuthor(authors) {
    const safe = escapeHtml(authors);
    return safe
      .replace(/Zhang,\s*K\.?(?:,\s*)?[\*#]?/g, (m) => `<strong>${m}</strong>`)
      .replace(/Zhang\s+Kun,?/g, (m) => `<strong>${m}</strong>`);
  }

  /* ------------------------------------------------------------------------
     Tab Switching (Zero-Reload, Hash-Synced)
     ------------------------------------------------------------------------ */
  function getTabFromHash() {
    const raw = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    return validTabs.includes(raw) ? raw : 'about';
  }

  function switchTab(tabId, opts = {}) {
    const target = validTabs.includes(tabId) ? tabId : 'about';
    state.tab = target;

    document.querySelectorAll('.tab-view').forEach((panel) => {
      panel.classList.toggle('active', panel.dataset.tab === target);
    });

    document.querySelectorAll('[data-tab-link]').forEach((link) => {
      link.classList.toggle('active', link.dataset.tabLink === target);
    });

    if (opts.updateHash !== false) {
      const nextHash = target === 'about' ? '#about' : `#${target}`;
      if (window.location.hash !== nextHash) {
        if (history.pushState) {
          history.pushState(null, '', nextHash);
        } else {
          window.location.hash = nextHash;
        }
      }
    }

    if (opts.scrollTop !== false) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    // Close mobile menu if open
    const mobileNav = document.getElementById('mobileNav');
    const menuToggle = document.getElementById('menuToggle');
    if (mobileNav && mobileNav.classList.contains('open')) {
      mobileNav.classList.remove('open');
      menuToggle?.setAttribute('aria-expanded', 'false');
    }

    updateProgress();
  }

  document.querySelectorAll('[data-tab-link]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      switchTab(link.dataset.tabLink);
    });
  });

  const brandHomeLink = document.getElementById('brandHomeLink');
  if (brandHomeLink) {
    brandHomeLink.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = window.location.origin === 'null'
        ? window.location.pathname
        : window.location.origin + window.location.pathname;
    });
  }

  window.addEventListener('hashchange', () => {
    switchTab(getTabFromHash(), { updateHash: false });
  });

  /* ------------------------------------------------------------------------
     Publications Filter & Search
     ------------------------------------------------------------------------ */
  function updateFilterCounts() {
    if (!pubs.length) return;
    const counts = {
      all: pubs.length,
      first: pubs.filter((p) => p.first).length,
      esi: pubs.filter((p) => p.esi).length,
    };
    document.querySelectorAll('.filter-btn').forEach((btn) => {
      const key = btn.dataset.filter;
      const span = btn.querySelector('.filter-count');
      if (span && counts[key] !== undefined) {
        span.textContent = counts[key];
      }
    });
  }

  function getFilteredPubs() {
    const q = state.query.trim().toLowerCase();
    return pubs
      .map((p, i) => ({ ...p, globalIndex: pubs.length - i }))
      .filter((p) => {
        if (state.filter === 'first' && !p.first) return false;
        if (state.filter === 'esi' && !p.esi) return false;
        if (q) {
          const hay = `${p.title} ${p.authors} ${p.venue} ${p.year} ${p.detail}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      });
  }

  function renderPublications() {
    const container = document.getElementById('pubListContainer');
    if (!container) return;

    const filtered = getFilteredPubs();
    if (filtered.length === 0) {
      container.innerHTML = `<div class="pub-empty">No publications match your current filter or search query.</div>`;
      return;
    }

    const groups = new Map();
    for (const p of filtered) {
      const yr = p.year || 'Other';
      if (!groups.has(yr)) groups.set(yr, []);
      groups.get(yr).push(p);
    }

    let html = '';
    for (const [year, items] of groups.entries()) {
      html += `<div class="pub-year-group">
        <div class="pub-year-label">${escapeHtml(year)}</div>
        <div class="pub-year-items">
          ${items
            .map((p) => {
              const idxLabel = String(p.globalIndex).padStart(2, '0');
              const titleHtml = p.url
                ? `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener">${escapeHtml(p.title)}</a>`
                : escapeHtml(p.title);
              const pdfHtml = p.pdf
                ? `<a class="pdf-btn" href="${escapeHtml(p.pdf)}" target="_blank" rel="noopener" title="Open PDF">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    PDF
                  </a>`
                : '';
              return `<article class="pub-entry">
                <span class="pub-idx">${idxLabel}</span>
                <div>
                  <h3 class="pub-title">${titleHtml}</h3>
                  <p class="pub-authors">${highlightAuthor(p.authors)}</p>
                  <div class="pub-meta">
                    <span class="pub-venue">${escapeHtml(p.venue)}</span>
                    ${p.detail ? `<span class="pub-detail">${escapeHtml(p.detail)}</span>` : ''}
                    ${p.esi ? `<span class="badge-esi">ESI Highly Cited</span>` : ''}
                    ${p.lang === 'cn' ? `<span class="badge-cn">In Chinese</span>` : ''}
                  </div>
                </div>
                ${pdfHtml}
              </article>`;
            })
            .join('')}
        </div>
      </div>`;
    }

    container.innerHTML = html;
  }

  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.filter = btn.dataset.filter;
      renderPublications();
    });
  });

  const searchInput = document.getElementById('pubSearch');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      renderPublications();
    });
  }

  /* ------------------------------------------------------------------------
     Copy Email
     ------------------------------------------------------------------------ */
  const copyBtn = document.getElementById('copyEmailBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const email = 'zhangkun3@mail.sysu.edu.cn';
      navigator.clipboard?.writeText(email).then(() => {
        const old = copyBtn.textContent;
        copyBtn.textContent = 'Copied';
        setTimeout(() => {
          copyBtn.textContent = old;
        }, 1600);
      });
    });
  }

  /* ------------------------------------------------------------------------
     Lightbox for Scientific Figures
     ------------------------------------------------------------------------ */
  const lightbox = document.getElementById('figureLightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.figure-plate').forEach((fig) => {
    fig.addEventListener('click', () => {
      const img = fig.querySelector('img');
      const cap = fig.querySelector('.fig-cap-text');
      if (!img || !lightbox || !lightboxImg) return;
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt || '';
      if (lightboxCaption) {
        lightboxCaption.textContent = cap ? cap.textContent : img.alt || '';
      }
      lightbox.classList.add('open');
      document.body.style.overflow = 'hidden';
    });
  });

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
  });

  /* ------------------------------------------------------------------------
     Mobile Nav & Reading Progress
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  const progressBar = document.getElementById('readingProgress');
  function updateProgress() {
    if (!progressBar) return;
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - doc.clientHeight;
    progressBar.style.width =
      maxScroll > 10 ? `${Math.min(100, (window.scrollY / maxScroll) * 100)}%` : '0%';
  }
  window.addEventListener('scroll', updateProgress, { passive: true });

  /* ------------------------------------------------------------------------
     Theme Toggle (Deep Hydro-Slate Light <-> Obsidian Dark)
     ------------------------------------------------------------------------ */
  const themeToggle = document.getElementById('themeToggle');
  const themeLabel = document.getElementById('themeLabel');

  function applyTheme(theme) {
    const mode = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = mode;
    if (themeLabel) {
      themeLabel.textContent = mode === 'dark' ? 'Light' : 'Dark';
    }
    if (themeToggle) {
      themeToggle.setAttribute(
        'aria-label',
        mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
      );
    }
    try {
      localStorage.setItem('kz_theme', mode);
    } catch (e) {}
  }

  if (themeToggle) {
    applyTheme(document.documentElement.dataset.theme || 'light');
    themeToggle.addEventListener('click', () => {
      const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  // Init
  updateFilterCounts();
  renderPublications();
  switchTab(getTabFromHash(), { updateHash: false, scrollTop: false });
})();
