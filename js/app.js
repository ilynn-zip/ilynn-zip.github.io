/* ============================================================
   APP — данные: загрузка + i18n + рендер + мысли
   ============================================================ */
window.App = (function () {
    'use strict';

    /* ══════════════════════════════════════════
       LOADER
       ══════════════════════════════════════════ */
    const cache = {};

    async function fetchJSON(name) {
        if (cache[name]) return cache[name];
        const url = `${CONFIG.dataBase}/${name}.json`;
        const res = await fetch(url, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status} — ${url}`);
        const data = await res.json();
        cache[name] = data;
        return data;
    }

    function pickLang(all, lang) {
        if (!all) return null;
        return all[lang] || all[CONFIG.defaultLang] || Object.values(all)[0];
    }

    async function loadPortfolio(lang) {
        const all = await fetchJSON('main');
        return pickLang(all, lang);
    }

    async function loadProjects(lang) {
        const all = await fetchJSON('projects');
        return pickLang(all, lang);
    }

    async function loadThoughts(lang) {
        try {
            const all = await fetchJSON('thoughts');
            const t = pickLang(all, lang);
            return (t && t.thoughts) || null;
        } catch (e) {
            console.warn('[app] thoughts unavailable:', e);
            return null;
        }
    }

    /* ══════════════════════════════════════════
       TYPEWRITER
       ══════════════════════════════════════════ */
    let thoughtsToken = 0;

    const delay = ms => new Promise(r => setTimeout(r, ms));

    async function typeText(el, text, token, speed) {
        const chars = Array.from(text);
        el.textContent = '';
        for (let i = 0; i < chars.length; i++) {
            if (token !== thoughtsToken) return false;
            el.textContent += chars[i];
            await delay(speed);
        }
        return true;
    }

    async function eraseText(el, token, speed) {
        const chars = Array.from(el.textContent);
        for (let i = chars.length - 1; i >= 0; i--) {
            if (token !== thoughtsToken) return false;
            el.textContent = chars.slice(0, i).join('');
            await delay(speed);
        }
        return true;
    }

    function startThoughtsCycle(thoughts) {
        const el = document.getElementById('quote');
        if (!el || !Array.isArray(thoughts) || !thoughts.length) return;

        const token = ++thoughtsToken;
        let lastIdx = -1;

        (async function loop() {
            while (token === thoughtsToken) {
                let idx;
                if (thoughts.length === 1) {
                    idx = 0;
                } else {
                    do { idx = Math.floor(Math.random() * thoughts.length); }
                    while (idx === lastIdx);
                }
                lastIdx = idx;

                const ok1 = await typeText(el, thoughts[idx], token, 38);
                if (!ok1) return;

                await delay(100000 + Math.random() * 10000);
                if (token !== thoughtsToken) return;

                const ok2 = await eraseText(el, token, 16);
                if (!ok2) return;

                await delay(350);
            }
        })();
    }

    /* ══════════════════════════════════════════
       RENDER
       ══════════════════════════════════════════ */
    function setText(id, value) {
        const el = document.getElementById(id);
        if (el && value != null) el.textContent = value;
    }

    function renderTopbar(d) {
        setText('brand-text', d.topbar.brand);
        setText('role-top', d.topbar.role);
        setText('year', d.topbar.year || new Date().getFullYear());
    }

    function renderProfile(d) {
        const p = d.profile || {};

        setText('wm-profile', p.watermark);
        setText('kicker-profile', p.kicker);
        setText('name-first', p.nameFirst);

        const last = document.getElementById('name-last');
        if (last) {
            last.textContent = p.nameLast || '';
            last.setAttribute('data-text', p.nameLast || '');
        }

        const img = document.getElementById('portrait');

        if (img) {
            if (p.portrait) {
                const newSrc = `${CONFIG.assetsBase}/${p.portrait}`;
                if (img.getAttribute('src') !== newSrc) {
                    img.src = newSrc;
                }
            }
            img.alt = p.portraitAlt || '';
        }

        setText('role', p.role);
        setText('bio', p.bio);

        const skills = document.getElementById('skills');
        if (skills) {
            skills.innerHTML = '';
            (p.skills || []).forEach(s => {
                const el = document.createElement('span');
                el.textContent = s;
                skills.appendChild(el);
            });
        }

        const contacts = document.getElementById('contacts');
        if (contacts) {
            contacts.innerHTML = '';
            (d.contacts || []).forEach(c => contacts.appendChild(makeContact(c)));
        }
    }

    function makeContact(c) {
        const a = document.createElement('a');
        a.className = 'contact-btn';
        a.href = c.href || '#';
        if (c.target) {
            a.target = c.target;
            if (c.target === '_blank') a.rel = 'noopener noreferrer';
        } else if (/^https?:\/\//i.test(c.href || '')) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
        }

        const icon = document.createElement('span');
        icon.className = 'icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.innerHTML = CONFIG.icons[c.icon] || CONFIG.icons.link;

        const text = document.createElement('span');
        text.className = 'text';

        const lbl = document.createElement('span');
        lbl.className = 'lbl';
        lbl.textContent = c.label || '';

        const sub = document.createElement('span');
        sub.className = 'sub';
        sub.textContent = c.sub || '';

        text.appendChild(lbl);
        text.appendChild(sub);

        const arrow = document.createElement('span');
        arrow.className = 'arrow';
        arrow.textContent = '→';

        a.appendChild(icon);
        a.appendChild(text);
        a.appendChild(arrow);
        return a;
    }

    function renderWorksHead(d) {
        const w = d.works || {};
        setText('wm-works', w.watermark);
        setText('kicker-works', w.kicker);
        setText('works-title', w.title);
        setText('works-note', w.note);
    }

    function renderProjects(projects) {
        const grid = document.getElementById('projects-grid');
        if (!grid) return;

        const list = projects || [];

        if (grid.children.length === list.length) {
            list.forEach((proj, i) => updateProjectCard(grid.children[i], proj));
            return;
        }

        grid.innerHTML = '';
        list.forEach(proj => grid.appendChild(makeProject(proj)));
    }

    function updateProjectCard(card, proj) {
        const h3 = card.querySelector('.project-meta h3');
        if (h3) h3.textContent = proj.name || '';

        const p = card.querySelector('.project-meta p');
        if (p) p.textContent = proj.type || '';

        const idx = card.querySelector('.project-index');
        if (idx) idx.textContent = proj.index || '';

        const img = card.querySelector('img');
        if (img) img.alt = proj.imageAlt || proj.name || '';

        const desc = card.querySelector('.project-desc');
        if (proj.description) {
            if (desc) {
                desc.textContent = proj.description;
            } else {
                const thumb = card.querySelector('.project-thumb');
                if (thumb) {
                    const newDesc = document.createElement('div');
                    newDesc.className = 'project-desc';
                    newDesc.textContent = proj.description;
                    thumb.appendChild(newDesc);
                }
            }
        } else if (desc) {
            desc.remove();
        }

        // ссылка — если изменилась
        if (proj.href && card.tagName === 'A') {
            card.href = proj.href;
        }
    }

    function makeProject(proj) {
        const tag = proj.href ? 'a' : 'article';
        const card = document.createElement(tag);
        card.className = 'project';

        if (proj.href) {
            card.href = proj.href;
            if (proj.target) {
                card.target = proj.target;
                if (proj.target === '_blank') card.rel = 'noopener noreferrer';
            } else if (/^https?:\/\//i.test(proj.href)) {
                card.target = '_blank';
                card.rel = 'noopener noreferrer';
            }
        }

        const thumb = document.createElement('div');
        thumb.className = 'project-thumb';

        const img = document.createElement('img');
        if (proj.image) {
            img.src = `${CONFIG.imageBase}/${proj.image}`;
        }
        img.alt = proj.imageAlt || proj.name || '';
        img.loading = 'lazy';

        img.addEventListener('error', () => {
            img.style.background = 'var(--bg-2)';
            img.removeAttribute('src');
        });

        thumb.appendChild(img);

        const idx = document.createElement('span');
        idx.className = 'project-index';
        idx.textContent = proj.index || '';
        thumb.appendChild(idx);

        if (proj.description) {
            const desc = document.createElement('div');
            desc.className = 'project-desc';
            desc.textContent = proj.description;
            thumb.appendChild(desc);
        }

        const meta = document.createElement('div');
        meta.className = 'project-meta';

        const h3 = document.createElement('h3');
        h3.textContent = proj.name || '';

        const p = document.createElement('p');
        p.textContent = proj.type || '';

        meta.appendChild(h3);
        meta.appendChild(p);

        card.appendChild(thumb);
        card.appendChild(meta);
        return card;
    }

    function renderNav(d) {
        document.querySelectorAll('[data-nav]').forEach(btn => {
            const key = btn.getAttribute('data-nav');
            if (d.nav && d.nav[key] != null) btn.textContent = d.nav[key];
        });
    }

    function renderFooter(d) {
        const el = document.getElementById('foot-right');
        if (!el) return;
        const year = new Date().getFullYear();
        const name = [d.profile && d.profile.nameLast]
            .filter(Boolean).join(' ').trim();
        el.textContent = name ? `© ${year} ${name}. All rights reserved.` : `© ${year}. All rights reserved.`;
    }

    function renderAll(portfolio, projects, thoughts) {
        if (portfolio.meta && portfolio.meta.title) {
            document.title = portfolio.meta.title;
        }

        renderTopbar(portfolio);
        renderProfile(portfolio);
        renderWorksHead(portfolio);
        renderNav(portfolio);
        renderProjects(projects);
        renderFooter(portfolio);

        if (thoughts && thoughts.length) {
            startThoughtsCycle(thoughts);
        } else if (portfolio.profile && portfolio.profile.quote) {
            const el = document.getElementById('quote');
            if (el) el.textContent = portfolio.profile.quote;
        }

        if (portfolio.aria) {
            const tBtn = document.getElementById('theme-toggle');
            const lBtn = document.getElementById('lang-toggle');
            if (tBtn) tBtn.setAttribute('aria-label', portfolio.aria.theme || '');
            if (lBtn) lBtn.setAttribute('aria-label', portfolio.aria.lang || '');
        }
    }

    /* ══════════════════════════════════════════
       I18N
       ══════════════════════════════════════════ */
    const html = document.documentElement;
    const langBtn = document.getElementById('lang-toggle');
    let pendingLang = null;

    function detectLang() {
        try {
            const saved = localStorage.getItem('lang');
            if (saved && CONFIG.supportedLangs.includes(saved)) return saved;
        } catch (e) { }

        const browser = (navigator.language || 'en').toLowerCase();
        for (const lang of CONFIG.supportedLangs) {
            if (browser.startsWith(lang)) return lang;
        }
        return CONFIG.defaultLang;
    }

    function currentLang() {
        return html.getAttribute('lang') || detectLang();
    }

    async function loadLang(lang, opts) {
        opts = opts || {};
        pendingLang = lang;

        const [portfolio, projects, thoughts] = await Promise.all([
            loadPortfolio(lang),
            loadProjects(lang),
            loadThoughts(lang)
        ]);

        if (pendingLang !== lang) return null;

        renderAll(portfolio, projects, thoughts);
        html.setAttribute('lang', lang);
        if (langBtn) langBtn.textContent = lang.toUpperCase();

        try { localStorage.setItem('lang', lang); } catch (e) { }

        if (opts.onSuccess) opts.onSuccess();
        return { portfolio, projects, thoughts };
    }

    function showError(err) {
        const el = document.getElementById('load-error');
        if (!el) return;
        el.hidden = false;
        el.innerHTML =
            '<div>' +
            '<div style="margin-bottom:12px;">Load error</div>'
        '<div style="opacity:.4; font-size:9px; margin-top:16px;">' +
            (err && err.message || err) +
            '</div>' +
            '</div>';
        console.error('[app]', err);
    }

    function init() {
        langBtn.addEventListener('click', () => {
            const next = currentLang() === 'en' ? 'ru' : 'en';
            loadLang(next).catch(err => {
                console.warn('[app] switch failed:', err);
            });
        });

        return loadLang(currentLang(), {
            onSuccess: () => document.body.classList.remove('loading')
        }).catch(err => {
            document.body.classList.remove('loading');
            showError(err);
        });
    }

    return { init, loadLang, currentLang };
})();