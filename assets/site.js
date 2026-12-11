/* LabX Co: English / Chinese switch, shared by every page.
   Mark text with data-zh="中文" (may hold simple HTML). Optional: data-zh-alt, data-zh-aria, data-zh-placeholder, data-zh-content (meta).
   The choice is remembered on this device; ?lang=zh or ?lang=en in the address also sets it. */
(function () {
  var KEY = 'labx-lang';
  function pick() {
    var q = /[?&]lang=(zh|en)\b/.exec(location.search);
    if (q) { try { localStorage.setItem(KEY, q[1]); } catch (e) {} return q[1]; }
    try { return localStorage.getItem(KEY) === 'zh' ? 'zh' : 'en'; } catch (e) { return 'en'; }
  }
  var ATTRS = [['data-zh-alt', 'alt'], ['data-zh-aria', 'aria-label'], ['data-zh-placeholder', 'placeholder'], ['data-zh-content', 'content'], ['data-zh-title', 'title']];
  function apply(lang) {
    var zh = lang === 'zh';
    document.documentElement.lang = zh ? 'zh-Hans' : 'en';
    document.querySelectorAll('[data-zh]').forEach(function (el) {
      if (!el.hasAttribute('data-en')) el.setAttribute('data-en', el.innerHTML);
      el.innerHTML = zh ? el.getAttribute('data-zh') : el.getAttribute('data-en');
    });
    ATTRS.forEach(function (pair) {
      document.querySelectorAll('[' + pair[0] + ']').forEach(function (el) {
        var keep = 'data-en-' + pair[1];
        if (!el.hasAttribute(keep)) el.setAttribute(keep, el.getAttribute(pair[1]) || '');
        el.setAttribute(pair[1], zh ? el.getAttribute(pair[0]) : el.getAttribute(keep));
      });
    });
    document.querySelectorAll('[data-lang-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang-set') === lang));
    });
    document.dispatchEvent(new CustomEvent('labx-lang', { detail: lang }));
  }
  window.labxLang = function () { return document.documentElement.lang === 'zh-Hans' ? 'zh' : 'en'; };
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
