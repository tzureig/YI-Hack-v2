var APP = APP || {};

/*
 * Language switch (English / Deutsch).
 *
 * The pages stay in English. With German selected every text node, placeholder,
 * title and button label whose (whitespace-normalized) English text is in
 * APP_I18N_DE is replaced, also for content added later by the page scripts
 * (MutationObserver). Code snippets (pre, code, textarea) and option values are
 * never touched, so configuration values stay the same.
 * The choice is stored in the browser; default is the browser language.
 *
 * ES5 on purpose (the build uses yui-compressor).
 */
APP.i18n = (function() {

    var STORE_KEY = 'yihack-lang';
    var lang = 'en';
    var dict = null;

    function readLang() {
        var l = null;
        try {
            l = window.localStorage.getItem(STORE_KEY);
        } catch (e) {}
        if (l !== 'de' && l !== 'en') {
            l = String(navigator.language || '').toLowerCase().indexOf('de') === 0 ? 'de' : 'en';
        }
        return l;
    }

    function translate(s) {
        if (!dict || !s) return null;
        var key = s.replace(/\s+/g, ' ').replace(/^ | $/g, '');
        if (!key || !dict.hasOwnProperty(key)) return null;
        var val = dict[key];
        if (val === key) return null;
        var lead = s.match(/^\s*/)[0];
        var trail = s.match(/\s*$/)[0];
        return lead + val + trail;
    }

    function skip(el) {
        while (el && el.nodeType === 1) {
            var n = el.nodeName;
            if (n === 'PRE' || n === 'CODE' || n === 'TEXTAREA' || n === 'SCRIPT' || n === 'STYLE' ||
                (el.getAttribute && el.getAttribute('data-noi18n') !== null)) {
                return true;
            }
            el = el.parentNode;
        }
        return false;
    }

    function doText(node) {
        if (skip(node.parentNode)) return;
        var t = translate(node.nodeValue);
        if (t !== null) node.nodeValue = t;
    }

    function doAttrs(el) {
        if (skip(el)) return;
        var names = ['placeholder', 'title'];
        for (var i = 0; i < names.length; i++) {
            var v = el.getAttribute(names[i]);
            if (v) {
                var t = translate(v);
                if (t !== null) el.setAttribute(names[i], t);
            }
        }
        if (el.nodeName === 'INPUT' && (el.type === 'button' || el.type === 'submit')) {
            var b = translate(el.value);
            if (b !== null) el.value = b;
        }
    }

    function apply(root) {
        if (!dict || !root) return;
        if (root.nodeType === 3) {
            doText(root);
            return;
        }
        if (root.nodeType !== 1) return;
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
        var n;
        while ((n = walker.nextNode())) doText(n);
        doAttrs(root);
        var els = root.querySelectorAll('[placeholder], [title], input[type="button"], input[type="submit"]');
        for (var i = 0; i < els.length; i++) doAttrs(els[i]);
    }

    function observe() {
        if (!window.MutationObserver) return;
        new MutationObserver(function(list) {
            for (var i = 0; i < list.length; i++) {
                var m = list[i];
                if (m.type === 'characterData') {
                    doText(m.target);
                } else if (m.type === 'attributes') {
                    doAttrs(m.target);
                } else {
                    for (var j = 0; j < m.addedNodes.length; j++) apply(m.addedNodes[j]);
                }
            }
        }).observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['placeholder', 'title', 'value']
        });
    }

    function addSwitch() {
        var nav = document.querySelector('nav ul');
        var theme = document.getElementById('theme-switcher');
        if (!nav || !theme) return;
        var li = document.createElement('li');
        li.className = 'nav-elem-right';
        var a = document.createElement('a');
        a.href = '#';
        a.id = 'lang-switch';
        a.setAttribute('data-noi18n', '');
        a.title = (lang === 'de') ? 'Switch to English' : 'Auf Deutsch umschalten';
        a.textContent = (lang === 'de') ? 'EN' : 'DE';
        a.onclick = function(e) {
            e.preventDefault();
            try {
                window.localStorage.setItem(STORE_KEY, lang === 'de' ? 'en' : 'de');
            } catch (err) {}
            window.location.reload();
        };
        li.appendChild(a);
        var themeLi = theme.parentNode;
        themeLi.parentNode.insertBefore(li, themeLi.nextSibling);
    }

    function init() {
        lang = readLang();
        document.documentElement.lang = lang;
        dict = (lang === 'de') ? (window.APP_I18N_DE || null) : null;
        addSwitch();
        if (dict) {
            apply(document.body);
            observe();
        }
    }

    function t(s) {
        var r = translate(s);
        return r === null ? s : r;
    }

    return {
        init: init,
        apply: apply,
        t: t,
        lang: function() { return lang; }
    };

})();
