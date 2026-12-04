// Три языка интерфейса: қазақша, русский, English.
// Словарь — js/i18n-dict.js (подключается раньше этого файла). Тексты на странице переводятся на лету:
// точные строки, шаблоны с числами ({n}), переводимыми ({s}) и дословными ({v}) вставками, блоки с разметкой (data-i18n).
// Не переводится всё внутри translate="no", code, pre, script, style, textarea — там условия задач и уроков.
// Выбор языка хранится в localStorage (noxel-lang); по умолчанию русский. Переключатель встаёт в [data-lang-switch].
(function () {
  'use strict';
  var LANGS = ['kk', 'ru', 'en'];
  var LABELS = { kk: 'ҚАЗ', ru: 'РУС', en: 'ENG' };
  var NAMES = { kk: 'Қазақша', ru: 'Русский', en: 'English' };
  var STORE = 'noxel-lang';
  var lang = 'ru';
  try {
    var q = new URLSearchParams(location.search).get('lang');
    var saved = localStorage.getItem(STORE);
    if (LANGS.indexOf(q) >= 0) { lang = q; localStorage.setItem(STORE, q); }
    else if (LANGS.indexOf(saved) >= 0) lang = saved;
  } catch (e) { }
  document.documentElement.lang = lang;

  var src = window.NOXEL_I18N || { exact: {}, templates: [], html: {} };
  var exact = Object.create(null);
  Object.keys(src.exact).forEach(function (k) { exact[norm(k)] = src.exact[k]; });
  var NUM = { n: 1, m: 1, k: 1 };
  var templates = src.templates.map(function (t) {
    var names = [];
    var re = '^' + norm(t.src).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{(n|m|k|s2|s|v2|v)\\\}/g, function (_, p) {
      names.push(p);
      return NUM[p] ? '([−+-]?\\d[\\d\\s.,]*%?)' : '(.+?)';
    }) + '$';
    return { re: new RegExp(re), names: names, t: t };
  }).sort(function (a, b) { return b.t.src.length - a.t.src.length; });
  function plural(num, forms) {
    var n = Math.abs(parseInt(String(num).replace(/[^\d]/g, ''), 10) || 0);
    if (forms.length === 1) return forms[0];
    if (lang === 'ru' && forms.length >= 3) {
      if (n % 10 === 1 && n % 100 !== 11) return forms[0];
      if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return forms[1];
      return forms[2];
    }
    return n === 1 ? forms[0] : forms[1];
  }

  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }

  function pick(entry) {
    if (!entry) return null;
    return Object.prototype.hasOwnProperty.call(entry, lang) ? entry[lang] : null;
  }
  function lookup(core) {
    var e = exact[core];
    if (e) return pick(e);
    for (var i = 0; i < templates.length; i++) {
      var T = templates[i], m = T.re.exec(core);
      if (!m) continue;
      var out = pick(T.t);
      if (out == null) return null;
      var vals = {};
      T.names.forEach(function (n, j) { if (vals[n] === undefined) vals[n] = m[j + 1]; });
      return out.replace(/\{(n|m|k)\|([^}]*)\}/g, function (_, p, forms) {
        return plural(vals[p], forms.split('|'));
      }).replace(/\{(n|m|k|s2|s|v2|v)\}/g, function (_, p) {
        var v = vals[p];
        if (v === undefined) return '';
        if (p === 's' || p === 's2') { var tr = translate(v); return tr == null ? v : tr; }
        return v;
      });
    }
    return null;
  }
  function translate(text) {
    var core = norm(text);
    if (!core) return null;
    var r = lookup(core);
    if (r != null) return r;
    var pre = (core.match(/^(\p{Extended_Pictographic}|[←-⇿⌀-⏿■-➿⬀-⯿]|️|‍|\s)+/u) || [''])[0];
    var post = (core.match(/(\p{Extended_Pictographic}|[←-⇿⌀-⏿■-➿⬀-⯿]|️|‍|\s)+$/u) || [''])[0];
    if (pre || post) {
      var mid = core.slice(pre.length, core.length - post.length);
      if (mid) { r = lookup(mid); if (r != null) return pre + r + post; }
    }
    if (core.indexOf(' · ') > 0) {
      var changed = false;
      var parts = core.split(' · ').map(function (part) {
        var tr = lookup(part);
        if (tr == null && /\p{Extended_Pictographic}|[\u2190-\u21FF]/u.test(part)) tr = translate(part);
        if (tr != null) { changed = true; return tr; }
        return part;
      });
      if (changed) return parts.join(' · ');
    }
    return null;
  }
  function t(s) { var r = translate(s); return r == null ? s : r; }

  var SKIP = 'script,style,code,pre,textarea,kbd,[translate="no"],.notranslate';
  var written = new WeakMap();
  function skip(el) { return !el || (el.closest && el.closest(SKIP)); }
  function doText(node) {
    var v = node.nodeValue;
    if (!v || written.get(node) === v || !/[A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(v)) return;
    if (skip(node.parentElement)) return;
    var r = translate(v);
    if (r == null) { written.set(node, v); return; }
    var lead = v.match(/^\s*/)[0], tail = v.match(/\s*$/)[0];
    var nv = lead + r + tail;
    written.set(node, nv);
    if (nv !== v) node.nodeValue = nv;
  }
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  function doAttr(el, a) {
    var v = el.getAttribute(a);
    if (!v || skip(el)) return;
    var key = 'i18n' + a;
    if (el[key] === v) return;
    var r = translate(v);
    el[key] = r == null ? v : r;
    if (r != null && r !== v) el.setAttribute(a, r);
  }
  function doHtml(el) {
    var k = el.getAttribute('data-i18n');
    var e = src.html[k];
    if (!e || el.i18nHtml === lang) return;
    el.i18nHtml = lang;
    if (Object.prototype.hasOwnProperty.call(e, lang)) el.innerHTML = e[lang];
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      if (skip(root)) return;
      if (root.hasAttribute('data-i18n')) doHtml(root);
      for (var i = 0; i < ATTRS.length; i++) if (root.hasAttribute(ATTRS[i])) doAttr(root, ATTRS[i]);
      if (root.tagName === 'INPUT' && /^(button|submit)$/i.test(root.type) && root.value) {
        var r = translate(root.value); if (r != null) root.value = r;
      }
    }
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    var n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) doText(n);
      else {
        if (n.hasAttribute('data-i18n')) doHtml(n);
        for (var j = 0; j < ATTRS.length; j++) if (n.hasAttribute(ATTRS[j])) doAttr(n, ATTRS[j]);
      }
    }
  }
  function doTitle() {
    var r = translate(document.title);
    if (r != null && r !== document.title) document.title = r;
  }

  var mo = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') { if (m.target.nodeType === 1) doAttr(m.target, m.attributeName); }
      else for (var j = 0; j < m.addedNodes.length; j++) {
        var a = m.addedNodes[j];
        if (a.nodeType === 3 && a.parentNode && a.parentNode.nodeName === 'TITLE') doTitle();
        else walk(a);
      }
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });

  var CSS = '.lang-switch{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:999px;background:rgba(20,10,46,.55);border:1px solid rgba(255,196,102,.45);font:800 12px/1 Nunito,system-ui,sans-serif;vertical-align:middle;flex:none}' +
    '.lang-switch button{all:unset;box-sizing:border-box;cursor:pointer;padding:7px 9px;border-radius:999px;color:#efe7ff;letter-spacing:.04em;line-height:1}' +
    '.lang-switch button:hover{background:rgba(255,255,255,.12)}.lang-switch button:focus-visible{outline:2px solid #FFC466;outline-offset:1px}' +
    '.lang-switch button[aria-pressed="true"]{background:#FF8A1F;color:#1A0F2E}' +
    '.lang-switch.float{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));z-index:2147483000;box-shadow:0 8px 24px rgba(0,0,0,.35)}' +
    // На узком экране видна только кнопка текущего языка; нажатие раскрывает остальные.
    '@media (max-width:640px){.lang-switch:not(.open) button[aria-pressed="false"]{display:none}.lang-switch:not(.open) button[aria-pressed="true"]::after{content:"\\25BE";margin-left:4px}}';
  function mount() {
    if (!document.getElementById('lang-switch-css')) {
      var st = document.createElement('style'); st.id = 'lang-switch-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    var slots = document.querySelectorAll('[data-lang-switch]');
    if (!slots.length && document.body && !document.body.hasAttribute('data-no-lang-float') && !/render=1/.test(location.hash)) {
      var f = document.createElement('div'); f.setAttribute('data-lang-switch', ''); f.className = 'float';
      document.body.appendChild(f); slots = [f];
    }
    Array.prototype.forEach.call(slots, function (slot) {
      if (slot.querySelector('button')) return;
      slot.classList.add('lang-switch');
      slot.setAttribute('role', 'group');
      slot.setAttribute('translate', 'no');
      slot.setAttribute('aria-label', { kk: 'Тіл', ru: 'Язык', en: 'Language' }[lang]);
      LANGS.forEach(function (l) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = LABELS[l]; b.title = NAMES[l]; b.lang = l;
        b.setAttribute('aria-pressed', String(l === lang));
        b.addEventListener('click', function (ev) {
          if (l === lang) { ev.stopPropagation(); slot.classList.toggle('open'); b.setAttribute('aria-expanded', String(slot.classList.contains('open'))); }
          else setLang(l);
        });
        slot.appendChild(b);
      });
    });
  }
  document.addEventListener('click', function () {
    Array.prototype.forEach.call(document.querySelectorAll('.lang-switch.open'), function (s) { s.classList.remove('open'); });
  });
  function setLang(l) {
    if (LANGS.indexOf(l) < 0 || l === lang) return;
    try { localStorage.setItem(STORE, l); } catch (e) { }
    var u = new URL(location.href);
    if (u.searchParams.has('lang')) { u.searchParams.set('lang', l); location.replace(u.toString()); }
    else location.reload();
  }
  window.NoxelI18n = { lang: lang, langs: LANGS, set: setLang, t: t, mount: mount };
  function boot() { walk(document.body); doTitle(); mount(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
