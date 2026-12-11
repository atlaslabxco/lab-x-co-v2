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
  function init() {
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
