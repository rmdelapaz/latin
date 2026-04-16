/* site-nav.js — Injects site header, dark mode toggle, and prev/next nav */
(function () {
  'use strict';

  /* ---- Lesson order ---- */
  const lessons = [
    { file: 'latin_alphabet_pronunciation.html',     title: 'Alphabet & Pronunciation' },
    { file: 'latin_nouns_cases.html',                 title: 'Nouns & the Case System' },
    { file: 'latin_first_second_declension.html',     title: 'First & Second Declensions' },
    { file: 'latin_third_fourth_fifth_declension.html', title: 'Third, Fourth & Fifth Declensions' },
    { file: 'latin_adjectives.html',                  title: 'Adjectives & Agreement' },
    { file: 'latin_verbs_present.html',               title: 'Verbs — Present Tense' },
    { file: 'latin_verbs_past.html',                  title: 'Verbs — Past Tenses' },
    { file: 'latin_verbs_future_subjunctive.html',    title: 'Verbs — Future & Subjunctive' },
    { file: 'latin_pronouns_prepositions.html',       title: 'Pronouns & Prepositions' },
    { file: 'latin_sentence_structure.html',          title: 'Sentence Structure & Word Order' },
    { file: 'latin_numbers_time_calendar.html',       title: 'Numbers, Time & Calendar' },
    { file: 'latin_daily_life_rome.html',             title: 'Daily Life in Rome' },
    { file: 'latin_law_science_medicine.html',        title: 'Latin in Law, Science & Medicine' },
    { file: 'latin_religion_philosophy.html',         title: 'Latin in Religion & Philosophy' },
    { file: 'latin_reading_real_latin.html',          title: 'Reading Real Latin' },
    { file: 'latin_legacy_modern.html',               title: "Latin's Legacy & Modern Usage" },
  ];

  /* ---- Dark mode ---- */
  const saved = localStorage.getItem('theme');
  if (saved) {
    document.documentElement.setAttribute('data-theme', saved);
  } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    updateIcon();
  }

  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') || 'light';
  }

  function updateIcon() {
    const el = document.querySelector('.theme-icon');
    if (el) el.textContent = currentTheme() === 'dark' ? '☀️' : '🌙';
  }

  /* ---- Build header ---- */
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `
    <a href="/index.html" class="site-brand">🏛️ Latin Course</a>
    <nav class="nav-links">
      <a href="/index.html">Lessons</a>
      <a href="https://rays-home.netlify.app/" target="_blank" rel="noopener">Ray's House of Fun</a>
      <a href="https://rays-home.netlify.app/contact" target="_blank" rel="noopener">Contact</a>
      <label class="theme-toggle-label">
        <span class="theme-icon icon">${currentTheme() === 'dark' ? '☀️' : '🌙'}</span>
        <button class="theme-toggle" aria-label="Toggle dark mode"></button>
      </label>
    </nav>
  `;
  document.body.prepend(header);

  header.querySelector('.theme-toggle').addEventListener('click', toggleTheme);

  /* ---- Wrap existing content ---- */
  const isIndex = /index\.html$/i.test(location.pathname) || location.pathname.endsWith('/');
  if (!isIndex) {
    const existing = Array.from(document.body.children).filter(el => el !== header);
    const wrap = document.createElement('div');
    wrap.className = 'content-wrap';
    existing.forEach(el => wrap.appendChild(el));
    document.body.appendChild(wrap);
  }

  /* ---- Prev / Next nav (lesson pages only) ---- */
  if (!isIndex) {
    const currentFile = location.pathname.split('/').pop();
    const idx = lessons.findIndex(l => l.file === currentFile);

    if (idx !== -1) {
      const nav = document.createElement('nav');
      nav.className = 'lesson-nav';

      if (idx > 0) {
        const prev = lessons[idx - 1];
        nav.innerHTML += `<a href="${prev.file}">← ${prev.title}</a>`;
      } else {
        nav.innerHTML += '<span class="spacer"></span>';
      }

      nav.innerHTML += `<a href="/index.html" style="background:var(--card-bg);color:var(--primary-color);border:1px solid var(--border-color);">All Lessons</a>`;

      if (idx < lessons.length - 1) {
        const next = lessons[idx + 1];
        nav.innerHTML += `<a href="${next.file}">${next.title} →</a>`;
      } else {
        nav.innerHTML += '<span class="spacer"></span>';
      }

      const wrap = document.querySelector('.content-wrap') || document.body;
      wrap.appendChild(nav);
    }
  }

  /* ---- Quiz interactivity ---- */
  document.querySelectorAll('.quiz-question').forEach(q => {
    const options = q.querySelectorAll('.quiz-option');
    const feedback = q.querySelector('.quiz-feedback');
    options.forEach(opt => {
      opt.addEventListener('click', () => {
        options.forEach(o => o.classList.remove('selected', 'correct', 'incorrect'));
        opt.classList.add('selected');
        const ok = opt.dataset.correct === 'true';
        opt.classList.add(ok ? 'correct' : 'incorrect');
        if (feedback) {
          feedback.textContent = ok ? ('Correct! ' + (opt.dataset.explanation || '')) : ('Try again. ' + (opt.dataset.hint || ''));
          feedback.className = 'quiz-feedback ' + (ok ? 'correct' : 'incorrect');
        }
      });
    });
  });

  /* ---- Site footer ---- */
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `
    <p>© ${new Date().getFullYear()} <a href="https://rays-home.netlify.app/" target="_blank" rel="noopener">Ray's House of Fun</a> · 
    <a href="https://rays-home.netlify.app/contact" target="_blank" rel="noopener">Contact</a></p>
  `;
  document.body.appendChild(footer);
})();
