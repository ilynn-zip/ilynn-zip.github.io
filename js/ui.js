/* ============================================================
   UI — тема + слайдер + инициализация
   ============================================================ */
window.UI = (function () {
    'use strict';

    /* ══════════════════════════════════════════
       THEME
       ══════════════════════════════════════════ */
    const html = document.documentElement;
    const themeBtn = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');

    function currentTheme() {
        return html.getAttribute('data-theme') || 'dark';
    }

    function applyTheme(theme) {
        html.setAttribute('data-theme', theme);
        if (themeIcon) {
            themeIcon.innerHTML = theme === 'dark'
                ? CONFIG.themeIcons.sun
                : CONFIG.themeIcons.moon;
        }
        try { localStorage.setItem('theme', theme); } catch (e) { }
    }

    function initTheme() {
        applyTheme(currentTheme());
        themeBtn.addEventListener('click', () => {
            applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
        });
    }

    /* ══════════════════════════════════════════
       SLIDER
       ══════════════════════════════════════════ */
    const track = document.querySelector('.track');
    const sections = Array.from(document.querySelectorAll('.section'));
    const navBtns = Array.from(document.querySelectorAll('.section-nav button'));
    const footNum = document.getElementById('foot-num');

    let current = 0;
    let locked = false;
    const LOCK_MS = 1050;

    function renderSlide() {
        track.style.transform = 'translateX(-' + (current * 100) + 'vw)';
        navBtns.forEach((b, i) => b.classList.toggle('active', i === current));
        if (footNum) footNum.textContent = String(current + 1).padStart(2, '0');
    }

    function goTo(i) {
        i = Math.max(0, Math.min(sections.length - 1, i));
        if (i === current || locked) return;
        locked = true;
        current = i;
        renderSlide();
        setTimeout(() => { locked = false; }, LOCK_MS);
    }

    function onWheel(e) {
        if (locked) { e.preventDefault(); return; }
        const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        if (Math.abs(delta) < 10) return;

        const dir = delta > 0 ? 1 : -1;
        const sec = sections[current];
        const scroller = sec.querySelector('.section-scroll');

        if (scroller && scroller.scrollHeight > scroller.clientHeight + 2) {
            const atTop = scroller.scrollTop <= 0;
            const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
            if (dir > 0 && !atBottom) return;
            if (dir < 0 && !atTop) return;
        }
        goTo(current + dir);
    }

    function initSlider() {
        window.addEventListener('wheel', onWheel, { passive: false });

        window.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goTo(current + 1); }
            if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goTo(current - 1); }
        });

        let tx = 0, ty = 0, tt = 0;
        window.addEventListener('touchstart', (e) => {
            tx = e.touches[0].clientX;
            ty = e.touches[0].clientY;
            tt = Date.now();
        }, { passive: true });

        window.addEventListener('touchend', (e) => {
            if (Date.now() - tt > 700) return;
            const dx = e.changedTouches[0].clientX - tx;
            const dy = e.changedTouches[0].clientY - ty;
            if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                goTo(current + (dx < 0 ? 1 : -1));
            }
        }, { passive: true });

        navBtns.forEach(btn => btn.addEventListener('click', () => goTo(Number(btn.dataset.i))));
        window.addEventListener('resize', renderSlide);
        renderSlide();
    }

    /* ══════════════════════════════════════════
       INIT
       ══════════════════════════════════════════ */
    function init() {
        initTheme();
        initSlider();
        App.init();
    }

    return { init };
})();

/* auto-start */
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', UI.init);
} else {
    UI.init();
}