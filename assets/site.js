/* LabX Co: English / Traditional Chinese / Simplified Chinese switch, shared by every page.
   Mark text with data-zh="简体" (may hold simple HTML). Optional: data-zh-alt, data-zh-aria, data-zh-placeholder, data-zh-content, data-zh-title.
   Traditional Chinese lives in matching data-zht... attributes, made by tools/zh-hant.py (run it after changing Chinese text).
   Language codes: en, zht (繁體), zh (简体). The choice is remembered on this device; ?lang=en|zht|zh in the address also sets it. */
(function () {
  var KEY = 'labx-lang', LANGS = ['en', 'zht', 'zh'];
  var HTML_LANG = { en: 'en', zht: 'zh-Hant', zh: 'zh-Hans' };
  function pick() {
    var q = /[?&]lang=(zht|zh|en)\b/.exec(location.search);
    if (q) { try { localStorage.setItem(KEY, q[1]); } catch (e) {} return q[1]; }
    try { var s = localStorage.getItem(KEY); return LANGS.indexOf(s) >= 0 ? s : 'en'; } catch (e) { return 'en'; }
  }
  var ATTRS = [['-alt', 'alt'], ['-aria', 'aria-label'], ['-placeholder', 'placeholder'], ['-content', 'content'], ['-title', 'title']];
  function apply(lang) {
    var pre = lang === 'en' ? null : 'data-' + lang; // data-zh or data-zht
    document.documentElement.lang = HTML_LANG[lang];
    document.querySelectorAll('[data-zh]').forEach(function (el) {
      if (!el.hasAttribute('data-en')) el.setAttribute('data-en', el.innerHTML);
      var v = pre && (el.getAttribute(pre) || el.getAttribute('data-zh'));
      el.innerHTML = pre ? v : el.getAttribute('data-en');
    });
    ATTRS.forEach(function (pair) {
      document.querySelectorAll('[data-zh' + pair[0] + ']').forEach(function (el) {
        var keep = 'data-en-' + pair[1];
        if (!el.hasAttribute(keep)) el.setAttribute(keep, el.getAttribute(pair[1]) || '');
        var v = pre && (el.getAttribute(pre + pair[0]) || el.getAttribute('data-zh' + pair[0]));
        el.setAttribute(pair[1], pre ? v : el.getAttribute(keep));
      });
    });
    document.querySelectorAll('[data-lang-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang-set') === lang));
    });
    document.dispatchEvent(new CustomEvent('labx-lang', { detail: lang }));
  }
  /* Returns 'en', 'zht' or 'zh'. */
  window.labxLang = function () {
    var l = document.documentElement.lang;
    return l === 'zh-Hant' ? 'zht' : l === 'zh-Hans' ? 'zh' : 'en';
  };
  /* Phone and tablet side menu, built from the header's own links, language switch and WhatsApp button. */
  function sideMenu() {
    var root = document.documentElement, bar = document.querySelector('.sx-head-in');
    var nav = bar && bar.querySelector('.sx-nav'), tools = bar && bar.querySelector('.sx-tools');
    if (!nav || !tools) return;
    var narrow = window.matchMedia('(max-width:900px)');
    function make(tag, cls, html) { var e = document.createElement(tag); e.className = cls; e.innerHTML = html || ''; return e; }
    function button(cls, en, zh, zht, path) {
      var b = make('button', cls, '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="' + path + '"/></svg>');
      b.type = 'button'; b.setAttribute('aria-label', en); b.setAttribute('data-zh-aria', zh); b.setAttribute('data-zht-aria', zht);
      return b;
    }
    var burger = button('sx-burger', 'Open menu', '打开菜单', '打開菜單', 'M1 4h18M1 10h18M1 16h18');
    var shut = button('sx-close', 'Close menu', '关闭菜单', '關閉菜單', 'M3 3l14 14M17 3L3 17');
    var scrim = make('div', 'sx-scrim'), menu = make('div', 'sx-menu'), top = make('div', 'sx-menu-top');
    menu.id = 'sx-menu'; menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-modal', 'true');
    menu.setAttribute('aria-label', 'Menu'); menu.setAttribute('data-zh-aria', '菜单'); menu.setAttribute('data-zht-aria', '菜單');
    burger.setAttribute('aria-controls', 'sx-menu'); burger.setAttribute('aria-expanded', 'false');
    top.appendChild(shut); menu.appendChild(top); menu.appendChild(nav.cloneNode(true)); menu.appendChild(tools.cloneNode(true));
    bar.appendChild(burger); document.body.appendChild(scrim); document.body.appendChild(menu);
    var isOpen = false;
    function set(open, refocus) {
      if (open === isOpen) return;
      isOpen = open;
      root.classList.toggle('sx-open', open);
      root.style.overflow = open ? 'hidden' : '';
      burger.setAttribute('aria-expanded', String(open));
      if (open) shut.focus({ preventScroll: true }); else if (refocus) burger.focus({ preventScroll: true });
    }
    burger.addEventListener('click', function () { set(true); });
    shut.addEventListener('click', function () { set(false, true); });
    scrim.addEventListener('click', function () { set(false, true); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    narrow.addEventListener('change', function () { if (!narrow.matches) set(false); });
    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') { set(false, true); return; }
      if (e.key !== 'Tab') return;
      var f = menu.querySelectorAll('a,button'), first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (!menu.contains(a) || (e.shiftKey ? a === first : a === last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    });
    /* Swipe right to close: the panel follows the finger; a short pull springs back. */
    var x0, y0, t0, dx = 0, drag = false, dead = true, dragged = 0;
    menu.addEventListener('touchstart', function (e) {
      dead = !isOpen || e.touches.length > 1; drag = false; dx = 0;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
    }, { passive: true });
    menu.addEventListener('touchmove', function (e) {
      if (dead) return;
      var mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
      if (!drag) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        if (mx <= Math.abs(my)) { dead = true; return; }
        drag = true; menu.style.transition = scrim.style.transition = 'none';
      }
      if (e.cancelable) e.preventDefault();
      dx = Math.max(0, mx);
      menu.style.transform = 'translateX(' + dx + 'px)';
      scrim.style.opacity = String(Math.max(0, 1 - dx / menu.offsetWidth));
    }, { passive: false });
    function release(e) {
      if (!drag) return;
      drag = false; dragged = Date.now();
      menu.style.transition = scrim.style.transition = ''; void menu.offsetWidth;
      menu.style.transform = scrim.style.opacity = '';
      if (e.type === 'touchend' && (dx > menu.offsetWidth * .3 || (dx > 30 && dx / (Date.now() - t0) > .5))) set(false, true);
    }
    menu.addEventListener('touchend', release); menu.addEventListener('touchcancel', release);
    menu.addEventListener('click', function (e) { if (Date.now() - dragged < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  function init() {
    sideMenu();
    apply(pick());
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-lang-set]');
      if (!b) return;
      var lang = b.getAttribute('data-lang-set');
      try { localStorage.setItem(KEY, lang); } catch (err) {}
      apply(lang);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
