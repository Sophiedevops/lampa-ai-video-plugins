(function () {
    'use strict';

    if (window.huangguo_lampa_plugin) return;
    window.huangguo_lampa_plugin = true;

    var PLUGIN_VERSION = '1.1.0';
    var SVC_NAME = 'huangguo';
    var MENU_TITLE = 'Huangguo Drama';
    var HISTORY_SOURCE = 'huangguo';
    var RECENT_KEY = 'hg_recent_v1';
    var RECENT_LIMIT = 20;
    var DEFAULT_PROXY = '';
    var TIMEOUT = 15000;
    var MAX_HTML_SIZE = 1048576;

    var ALLOWED_HOSTS = [
        'huangguodrama.ai',
        'media.huangguodrama.ai',
        'huangguo.chat'
    ];
    var RU_LANGS = ['ru', 'uk', 'be'];
    var ID_RE = /^[0-9]+$/;

    // A2: Полифиллы из vkvideo.js
    var polyMethods = ['toggleClass', 'removeClass', 'addClass', 'hasClass'];
    polyMethods.forEach(function (method) {
        if (typeof Object.prototype[method] !== 'function') {
            try {
                Object.defineProperty(Object.prototype, method, {
                    value: function (classes, status) {
                        if (this && this.classList) {
                            var el = this;
                            (classes || '').split(' ').forEach(function (c) {
                                if (!c) return;
                                var has = el.classList.contains(c);
                                if (method === 'toggleClass') {
                                    if (status && !has) el.classList.add(c);
                                    else if (!status && has) el.classList.remove(c);
                                } else if (method === 'addClass') {
                                    el.classList.add(c);
                                } else if (method === 'removeClass') {
                                    el.classList.remove(c);
                                }
                            });
                            if (method === 'hasClass') return el.classList.contains(classes);
                        }
                        return method === 'hasClass' ? false : this;
                    },
                    writable: true,
                    configurable: true,
                    enumerable: false
                });
            } catch (e) {}
        }
    });

    var ICON_MENU = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="6" y="2.5" width="12" height="19" rx="2.5" stroke="currentColor" stroke-width="2"/><path d="M10.5 9.5l4.5 2.5-4.5 2.5v-5z" fill="currentColor"/></svg>';
    var ICON_SEARCH = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';

    var STYLE = [
        '.items-line .card--huangguo { width: 15em; }',
        '.card--huangguo .card__view { padding-bottom: 133%; margin-bottom: 0.7em; }',
        '.card--huangguo .card__img { object-fit: cover; }',
        '.card--huangguo .card__title { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.3; max-height: 2.6em; }',
        '.card__hg-badge { position: absolute; right: 0.5em; bottom: 0.5em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(0, 0, 0, 0.8); font-size: 0.78em; font-weight: 600; color: #fff; }',
        '.card--hg-search .card__view { background: rgba(255, 255, 255, 0.08); }',
        '.card--hg-search svg { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 3em; height: 3em; opacity: 0.8; }'
    ].join('\n');

    var LANG = {
        hg_title: { ru: 'Huangguo Drama', uk: 'Huangguo Drama', en: 'Huangguo Drama', be: 'Huangguo Drama' },
        hg_search: { ru: 'Поиск', uk: 'Пошук', en: 'Search', be: 'Пошук' },
        hg_shelf_main: { ru: 'Короткие дорамы (6/40 Free · 9:16)', uk: 'Короткі дорами (6/40 Free · 9:16)', en: 'Short Dramas (6/40 Free · 9:16)', be: 'Кароткія дорамы (6/40 Free · 9:16)' },
        hg_stream_fail: { ru: 'Huangguo Drama: бесплатный MP4 не найден', uk: 'Huangguo Drama: безкоштовний MP4 не знайдено', en: 'Huangguo Drama: free MP4 not found', be: 'Huangguo Drama: бясплатны MP4 не знойдзены' },
        hg_recent: { ru: 'Недавно просмотренное', uk: 'Нещодавно переглянуте', en: 'Recently Watched', be: 'Нядаўна прагледзенае' },
        hg_proxy_name: { ru: 'CORS-прокси (для Web)', uk: 'CORS-проксі (для Web)', en: 'CORS Proxy (Desktop Web)', be: 'CORS-проксі (для Web)' },
        hg_proxy_descr: { ru: 'Используется только в браузере; на Android TV запросы идут напрямую', uk: 'Використовується лише в браузері; на Android TV напряму', en: 'Used on Desktop Web only; Android TV connects directly', be: 'Выкарыстоўваецца толькі ў браўзеры; на Android TV напрамую' }
    };

    var play_lock_until = 0;
    var cached_catalog = null;
    var card_modules = null;

    function initLang() {
        if (window.Lampa && Lampa.Lang && Lampa.Lang.add) Lampa.Lang.add(LANG);
    }

    function tr(key, fallback) {
        if (window.Lampa && Lampa.Lang && Lampa.Lang.translate) {
            var v = Lampa.Lang.translate(key);
            if (v && v !== key) return v;
        }
        return fallback || key;
    }

    function getLampaLang() {
        var raw = '';
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                raw = Lampa.Storage.get('language', '') || '';
            }
        } catch (e) {}
        if (!raw) raw = 'ru';
        return String(raw).toLowerCase().substring(0, 2);
    }

    function shouldPrioritizeRuAudio() {
        var code = getLampaLang();
        for (var i = 0; i < RU_LANGS.length; i++) {
            if (RU_LANGS[i] === code) return true;
        }
        return false;
    }

    function hgLocalePrefix() {
        return shouldPrioritizeRuAudio() ? 'ru' : 'en';
    }

    function sanitizeText(s) {
        if (s == null) return '';
        return String(s)
            .replace(/<[^>]*>/g, ' ')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&amp;/gi, '&')
            .replace(/&quot;/gi, '"')
            .replace(/&#39;|&#x27;|&apos;/gi, "'")
            .replace(/[<>]/g, '')
            .replace(/[\u0000-\u001F\u007F]/g, '')
            .replace(/\s+/g, ' ')
            .replace(/^\s+|\s+$/g, '');
    }

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function safeHttpUrl(url) {
        if (url == null) return '';
        var s = String(url).replace(/[\u0000-\u001F\u007F]/g, '').replace(/^\s+|\s+$/g, '');
        if (!s) return '';
        if (s.indexOf('//') === 0) s = 'https:' + s;
        if (!/^https?:\/\//i.test(s)) return '';
        if (s.length > 2048) return '';
        return s;
    }

    function hostFromUrl(url) {
        var m = /^https?:\/\/([^\/?#]+)/i.exec(safeHttpUrl(url));
        if (!m) return '';
        var h = m[1].toLowerCase();
        var at = h.indexOf('@');
        if (at !== -1) h = h.substring(at + 1);
        var colon = h.indexOf(':');
        if (colon !== -1) h = h.substring(0, colon);
        return h;
    }

    function isAllowedHost(url) {
        var host = hostFromUrl(url);
        if (!host) return false;
        for (var i = 0; i < ALLOWED_HOSTS.length; i++) {
            var d = ALLOWED_HOSTS[i];
            if (host === d) return true;
            if (host.length > d.length + 1 && host.substring(host.length - d.length - 1) === '.' + d) return true;
        }
        return false;
    }

    function isTvOrAndroid() {
        try {
            if (window.Lampa && Lampa.Platform) {
                if (Lampa.Platform.is && (Lampa.Platform.is('android') || Lampa.Platform.tv())) return true;
            }
        } catch (e) {}
        return /Android|TV|SmartTV|Web0S|Tizen/i.test(navigator.userAgent || '');
    }

    function disableDefaultSubtitles() {
        function sweep() {
            try {
                var vids = document.querySelectorAll('video');
                for (var i = 0; i < vids.length; i++) {
                    var tracks = vids[i].textTracks;
                    if (!tracks) continue;
                    for (var j = 0; j < tracks.length; j++) {
                        try { tracks[j].mode = 'disabled'; } catch (e) {}
                    }
                }
            } catch (e2) {}
        }
        sweep();
        setTimeout(sweep, 300);
        setTimeout(sweep, 1200);
        setTimeout(sweep, 2500);
    }

    function getProxyBase() {
        var p = '';
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                p = Lampa.Storage.get('huangguo_proxy', '') || '';
            }
        } catch (e) {}
        return String(p || DEFAULT_PROXY);
    }

    function buildProxyUrl(target) {
        var base = getProxyBase();
        if (!base) return target;
        if (base.indexOf('?') !== -1) return base + encodeURIComponent(target);
        if (base.charAt(base.length - 1) !== '/') base += '/';
        return base + encodeURIComponent(target);
    }

    function xhrGet(url, callback) {
        var xhr;
        var done = false;
        function finish(err, text) {
            if (done) return;
            done = true;
            callback(err, text);
        }
        try { xhr = new XMLHttpRequest(); } catch (e) { return finish(e, null); }
        try {
            xhr.open('GET', url, true);
            xhr.timeout = TIMEOUT;
        } catch (e2) { return finish(e2, null); }
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;
            if (xhr.status >= 200 && xhr.status < 300) finish(null, xhr.responseText || '');
            else finish(new Error('HTTP ' + xhr.status), null);
        };
        xhr.onerror = function () { finish(new Error('network'), null); };
        xhr.ontimeout = function () { finish(new Error('timeout'), null); };
        try { xhr.send(null); } catch (e3) { finish(e3, null); }
    }

    function hgFetchHtml(url, callback) {
        if (!isAllowedHost(url)) return callback(new Error('disallowed host'), null);

        if (isTvOrAndroid() && window.Lampa && Lampa.Reguest) {
            try {
                var net = new Lampa.Reguest();
                net.timeout(TIMEOUT);
                net.native(url, function (raw) {
                    callback(null, String(raw || ''));
                }, function () {
                    callback(new Error('hg native fail'), null);
                }, false, { dataType: 'text' });
                return;
            } catch (e) {}
        }

        xhrGet(buildProxyUrl(url), function (err, html) {
            if (!err && html) return callback(null, html);
            xhrGet(url, callback);
        });
    }

    function getCardModules() {
        if (!card_modules && window.Lampa && Lampa.Card && Lampa.Card.module) {
            card_modules = Lampa.Card.module('Card');
        }
        return card_modules;
    }

    function hgParseCatalogHtml(html) {
        var cards = [];
        var byId = {};
        if (!html) return cards;
        if (html.length > MAX_HTML_SIZE) html = html.substring(0, MAX_HTML_SIZE);
        var locale = hgLocalePrefix();
        var re = /href="\/(?:en|ru)\/(detail|video)\/([0-9]+)(?:\/[^"]*)?"/g;
        var m;
        while ((m = re.exec(html)) !== null) {
            var kind = m[1];
            var id = m[2];
            if (byId[id]) {
                // Отдаём приоритет ссылке /video/<id>/ (там сразу лежат MP4 эпизодов)
                if (kind === 'video' && byId[id].hg_kind !== 'video') {
                    byId[id].hg_kind = 'video';
                    byId[id].page_url = 'https://huangguodrama.ai/' + locale + '/video/' + id + '/';
                }
                continue;
            }

            var pos = m.index;
            var slice = html.substring(Math.max(0, pos - 200), Math.min(html.length, pos + 600));
            var altM = /alt="([^"]{2,120})"/i.exec(slice);
            var hM = /<h[234][^>]*>([^<]{2,120})<\/h[234]>/i.exec(slice);
            var title = sanitizeText((altM && altM[1]) || (hM && hM[1])) || ('Drama #' + id);

            var cover = 'https://huangguodrama.ai/covers/d/' + id + '.jpg';
            var card = {
                id: id,
                hg_kind: kind,
                source: HISTORY_SOURCE,
                title: title,
                name: title,
                img: cover,
                poster: cover,
                background: cover,
                page_url: 'https://huangguodrama.ai/' + locale + '/' + kind + '/' + id + '/',
                badge: shouldPrioritizeRuAudio() ? '6/40 · EN' : '6/40 Free',
                params: { module: getCardModules() }
            };
            byId[id] = card;
            cards.push(card);
        }
        return cards;
    }

    function hgLoadCatalog(callback) {
        var locale = hgLocalePrefix();
        var url = 'https://huangguodrama.ai/' + locale + '/';
        hgFetchHtml(url, function (err, html) {
            if (err || !html) return callback(err || new Error('empty html'), []);
            var cards = hgParseCatalogHtml(html);
            cached_catalog = cards;
            callback(null, cards);
        });
    }

    function hgSearch(query, callback) {
        var rawQ = String(query || '').replace(/^\s+|\s+$/g, '');
        if (!rawQ) return callback(null, []);
        var locale = hgLocalePrefix();

        // Если ввели прямой ID дорамы (например, 119061) — пробуем открыть карточку напрямую
        if (ID_RE.test(rawQ)) {
            var directUrl = 'https://huangguodrama.ai/' + locale + '/video/' + rawQ + '/';
            hgFetchHtml(directUrl, function (err, html) {
                if (!err && html) {
                    if (html.length > MAX_HTML_SIZE) html = html.substring(0, MAX_HTML_SIZE);
                    var tM = /<title[^>]*>([^<]+)<\/title>/i.exec(html);
                    var t = (tM && tM[1]) ? sanitizeText(tM[1].replace(/\s*\|\s*Huangguo Drama.*$/i, '')) : ('Drama #' + rawQ);
                    var cover = 'https://huangguodrama.ai/covers/d/' + rawQ + '.jpg';
                    return callback(null, [{
                        id: rawQ,
                        hg_kind: 'video',
                        source: HISTORY_SOURCE,
                        title: t,
                        name: t,
                        img: cover,
                        poster: cover,
                        background: cover,
                        page_url: directUrl,
                        badge: shouldPrioritizeRuAudio() ? '6/40 · EN' : '6/40 Free',
                        params: { module: getCardModules() }
                    }]);
                }
                callback(null, []);
            });
            return;
        }

        // Серверный поиск по всему каталогу huangguodrama.ai/<locale>/search/?q=...
        var searchUrl = 'https://huangguodrama.ai/' + locale + '/search/?q=' + encodeURIComponent(rawQ);
        hgFetchHtml(searchUrl, function (err, html) {
            if (!err && html) {
                var serverCards = hgParseCatalogHtml(html);
                if (serverCards.length) return callback(null, serverCards);
            }
            // Fallback: локальный фильтр по кэшу главной страницы
            var q = rawQ.toLowerCase();
            var list = cached_catalog || [];
            var out = [];
            for (var i = 0; i < list.length; i++) {
                if (list[i].title.toLowerCase().indexOf(q) !== -1 || list[i].id.indexOf(q) !== -1) {
                    out.push(list[i]);
                }
            }
            callback(null, out);
        });
    }

    function hgResolveStream(card, callback) {
        if (!card || !card.id || !ID_RE.test(String(card.id))) {
            return callback(new Error('invalid hg id'), null);
        }
        var locale = hgLocalePrefix();
        var targetUrl = card.page_url || ('https://huangguodrama.ai/' + locale + '/' + (card.hg_kind || 'video') + '/' + card.id + '/');
        hgFetchHtml(targetUrl, function (err, html) {
            if (err || !html) return callback(err || new Error('hg fetch fail'), null);
            if (html.length > MAX_HTML_SIZE) html = html.substring(0, MAX_HTML_SIZE);
            var mp4Re = /https?:\/\/(?:media\.huangguodrama\.ai|huangguo\.chat)\/motion\/[^\s"'<>\\]+\.mp4/g;
            var matches = [];
            var m;
            while ((m = mp4Re.exec(html)) !== null) {
                var u = safeHttpUrl(m[0]);
                if (u && isAllowedHost(u) && matches.indexOf(u) === -1) matches.push(u);
            }
            if (matches.length) {
                return callback(null, { url: matches[0], episodes: matches, type: 'mp4' });
            }
            callback(new Error('no mp4 found'), null);
        });
    }

    function getRecentList() {
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                var arr = Lampa.Storage.get(RECENT_KEY, []);
                return Array.isArray(arr) ? arr : [];
            }
        } catch (e) {}
        return [];
    }

    function saveRecentCard(card) {
        if (!card || !card.id) return;
        var id = String(card.id);
        var item = {
            id: id,
            hg_kind: String(card.hg_kind || 'video'),
            source: HISTORY_SOURCE,
            title: sanitizeText(card.title || card.name || ('Drama #' + id)),
            name: sanitizeText(card.title || card.name || ('Drama #' + id)),
            img: safeHttpUrl(card.img || card.poster || ''),
            poster: safeHttpUrl(card.poster || card.img || ''),
            background: safeHttpUrl(card.background || card.poster || ''),
            page_url: safeHttpUrl(card.page_url || ''),
            badge: String(card.badge || '')
        };
        var list = getRecentList();
        var out = [item];
        for (var i = 0; i < list.length; i++) {
            if (list[i] && String(list[i].id) !== id) out.push(list[i]);
            if (out.length >= RECENT_LIMIT) break;
        }
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.set) Lampa.Storage.set(RECENT_KEY, out);
        } catch (e) {}
    }

    function purgeGlobalFavoriteHistory() {
        try {
            if (!window.Lampa || !Lampa.Storage || !Lampa.Storage.get) return;
            var fav = Lampa.Storage.get('favorite', null);
            if (!fav || typeof fav !== 'object') return;
            var cards = Array.isArray(fav.card) ? fav.card : [];
            var ownIds = {}, keepIds = {}, i;
            for (i = 0; i < cards.length; i++) {
                if (cards[i] && cards[i].source === HISTORY_SOURCE) ownIds[String(cards[i].id)] = true;
            }
            var otherKeys = ['book', 'like', 'wath'];
            for (var k = 0; k < otherKeys.length; k++) {
                var arr = Array.isArray(fav[otherKeys[k]]) ? fav[otherKeys[k]] : [];
                for (i = 0; i < arr.length; i++) keepIds[String(arr[i])] = true;
            }
            var changed = false;
            var histKeys = ['history', 'viewed', 'continued'];
            for (var h = 0; h < histKeys.length; h++) {
                var hk = histKeys[h];
                if (!Array.isArray(fav[hk])) continue;
                var nextArr = [];
                for (i = 0; i < fav[hk].length; i++) {
                    if (ownIds[String(fav[hk][i])]) { changed = true; continue; }
                    nextArr.push(fav[hk][i]);
                }
                if (nextArr.length !== fav[hk].length) fav[hk] = nextArr;
            }
            if (changed) {
                fav.card = cards.filter(function (c) {
                    return !c || c.source !== HISTORY_SOURCE || keepIds[String(c.id)];
                });
                Lampa.Storage.set('favorite', fav);
            }
        } catch (e) {}
    }

    function installHistoryIsolation() {
        window.__lampa_isolated_sources = window.__lampa_isolated_sources || {};
        window.__lampa_isolated_sources[HISTORY_SOURCE] = true;
        if (window.Lampa && Lampa.Favorite && typeof Lampa.Favorite.add === 'function' && !Lampa.Favorite.add.__hgWrapped) {
            var prevAdd = Lampa.Favorite.add;
            var wrappedAdd = function (where, card) {
                if (card && card.source === HISTORY_SOURCE && (where === 'history' || where === 'viewed' || where === 'continued')) {
                    if (where === 'history') saveRecentCard(card);
                    return;
                }
                return prevAdd.apply(this, arguments);
            };
            wrappedAdd.__hgWrapped = true;
            Lampa.Favorite.add = wrappedAdd;
        }
        purgeGlobalFavoriteHistory();
    }

    function playDirect(video) {
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 5000;

        hgResolveStream(video, function (err, res) {
            if (!err && res && res.url && window.Lampa && Lampa.Player) {
                saveRecentCard(video);
                var tv = isTvOrAndroid();
                var mainUrl = tv ? res.url : buildProxyUrl(res.url);
                var playlist = [];
                if (res.episodes && res.episodes.length > 1) {
                    for (var i = 0; i < res.episodes.length; i++) {
                        playlist.push({
                            url: tv ? res.episodes[i] : buildProxyUrl(res.episodes[i]),
                            title: video.title + ' · Ep ' + (i + 1),
                            subtitles: []
                        });
                    }
                }
                Lampa.Player.play({
                    url: mainUrl,
                    title: video.title,
                    subtitles: []
                });
                if (playlist.length > 1 && Lampa.Player.playlist) {
                    Lampa.Player.playlist(playlist);
                }
                disableDefaultSubtitles();
                return;
            }
            play_lock_until = 0;
            if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                Lampa.Noty.show(tr('hg_stream_fail', 'Huangguo Drama: бесплатный MP4 не найден'));
            }
        });
    }

    function openVideo(video) { playDirect(video); }

    function startSearch() {
        if (!window.Lampa || !Lampa.Input) return;
        Lampa.Input.edit({
            title: tr('hg_search', 'Поиск') + ' Huangguo Drama',
            value: '',
            free: true,
            nosave: true
        }, function (value) {
            value = String(value || '').replace(/^\s+|\s+$/g, '');
            if (!value) return;
            Lampa.Activity.push({
                component: 'huangguo_search',
                title: tr('hg_search', 'Поиск') + ': ' + value,
                query: value,
                url: '',
                page: 1
            });
        });
    }

    var AGE_GATE_KEY = 'huangguo_age_gate';
    var AGE_LANG = {
        ru: {
            title: '18+',
            question: 'Этот раздел (Huangguo Drama) содержит материалы 18+. Вам исполнилось 18 лет?',
            yes: 'Да, мне есть 18 лет',
            no: 'Нет, мне нет 18 лет',
            denied: 'Доступ ограничен: контент 18+'
        },
        uk: {
            title: '18+',
            question: 'Цей розділ (Huangguo Drama) містить матеріали 18+. Вам виповнилося 18 років?',
            yes: 'Так, мені є 18 років',
            no: 'Ні, мені немає 18 років',
            denied: 'Доступ обмежено: контент 18+'
        },
        en: {
            title: '18+',
            question: 'Huangguo Drama contains 18+ content. Are you 18 years old or older?',
            yes: 'Yes, I am 18 or older',
            no: 'No, I am under 18',
            denied: 'Access restricted: 18+ content'
        },
        be: {
            title: '18+',
            question: 'Гэты раздзел (Huangguo Drama) змяшчае матэрыялы 18+. Вам споўнілася 18 гадоў?',
            yes: 'Так, мне ёсць 18 гадоў',
            no: 'Не, мне няма 18 гадоў',
            denied: 'Доступ абмежаваны: кантэнт 18+'
        }
    };

    function ageGateTexts() {
        var code = getLampaLang();
        return AGE_LANG[code] || AGE_LANG.ru;
    }

    function getAgeGateStatus() {
        var v = '';
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                v = Lampa.Storage.get(AGE_GATE_KEY, '') || '';
            }
        } catch (e) {}
        if (!v) {
            try { v = window.localStorage.getItem(AGE_GATE_KEY) || ''; } catch (e2) {}
        }
        return (v === 'allow' || v === 'deny') ? v : '';
    }

    function setAgeGateStatus(val) {
        val = (val === 'allow' || val === 'deny') ? val : '';
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.set) {
                Lampa.Storage.set(AGE_GATE_KEY, val);
            }
        } catch (e) {}
        try {
            if (val) window.localStorage.setItem(AGE_GATE_KEY, val);
            else window.localStorage.removeItem(AGE_GATE_KEY);
        } catch (e2) {}
    }

    function goHomeScreen() {
        var src = 'tmdb';
        var title = 'Главная';
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.field) {
                src = Lampa.Storage.field('source') || 'tmdb';
            }
        } catch (e) {}
        try {
            if (window.Lampa && Lampa.Lang && Lampa.Lang.translate) {
                title = Lampa.Lang.translate('title_main') || 'Главная';
            }
        } catch (e2) {}
        var params = { url: '', title: title, component: 'main', source: src, page: 1 };
        try {
            if (window.Lampa && Lampa.Activity) {
                if (typeof Lampa.Activity.replace === 'function') Lampa.Activity.replace(params);
                else Lampa.Activity.push(params);
            }
        } catch (e3) {
            try { Lampa.Activity.push(params); } catch (e4) {}
        }
        setTimeout(function () {
            try { Lampa.Controller.toggle('content'); } catch (e5) {}
        }, 60);
    }

    function showAgeGateBanner(onAllow) {
        var t = ageGateTexts();
        var answered = false;

        function onYes() {
            if (answered) return;
            answered = true;
            setAgeGateStatus('allow');
            try { Lampa.Modal.close(); } catch (e) {}
            setTimeout(function () {
                try { Lampa.Controller.toggle('content'); } catch (e2) {}
                if (typeof onAllow === 'function') onAllow();
            }, 40);
        }

        function onNo() {
            if (answered) return;
            answered = true;
            setAgeGateStatus('deny');
            try { Lampa.Modal.close(); } catch (e) {}
            try {
                if (window.Lampa && Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show(t.denied);
            } catch (e2) {}
            setTimeout(function () { goHomeScreen(); }, 40);
        }

        var htmlStr = '<div class="hg-age-gate" style="padding:1.2em 1em;text-align:center;">' +
            '<div style="font-size:2.4em;font-weight:700;margin-bottom:0.4em;color:#ff4d4f;">18+</div>' +
            '<div style="font-size:1.1em;line-height:1.45;margin-bottom:0.8em;">' + esc(t.question) + '</div>' +
            '</div>';
        var node = typeof window.$ === 'function' ? window.$(htmlStr) : htmlStr;

        try {
            Lampa.Modal.open({
                title: t.title,
                html: node,
                size: 'small',
                buttons: [
                    { name: t.yes, onSelect: onYes },
                    { name: t.no, onSelect: onNo }
                ],
                onBack: function () {
                    answered = true;
                    try { Lampa.Modal.close(); } catch (e) {}
                    setTimeout(function () { goHomeScreen(); }, 40);
                }
            });
            setTimeout(function () {
                try { Lampa.Controller.toggle('modal'); } catch (e) {}
            }, 60);
        } catch (e) {
            setTimeout(function () {
                if (typeof window.confirm === 'function' && window.confirm(t.question)) onYes();
                else onNo();
            }, 50);
        }
    }

    function checkAgeGate(onAllow) {
        var status = getAgeGateStatus();
        if (status === 'allow') {
            if (typeof onAllow === 'function') onAllow();
            return;
        }
        if (status === 'deny') {
            try {
                if (window.Lampa && Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show(ageGateTexts().denied);
            } catch (e) {}
            goHomeScreen();
            return;
        }
        showAgeGateBanner(onAllow);
    }

    function openCatalog() {
        checkAgeGate(function () {
            Lampa.Activity.push({
                component: 'huangguo_main',
                title: tr('hg_title', MENU_TITLE),
                url: '',
                page: 1
            });
        });
    }

    var CardView = {
        onCreate: function () {
            this.html.classList.add('card--huangguo');
            var view = this.html.querySelector('.card__view');
            if (view && this.data && this.data.badge) {
                var badge = document.createElement('div');
                badge.className = 'card__hg-badge';
                badge.textContent = this.data.badge;
                view.appendChild(badge);
            }
        }
    };

    function setupCard(card, video) {
        if (video.is_search) {
            card.use({
                onCreate: function () {
                    this.html.classList.add('card--huangguo', 'card--hg-search');
                    var view = this.html.querySelector('.card__view');
                    if (view) {
                        var iconWrap = document.createElement('div');
                        iconWrap.innerHTML = ICON_SEARCH;
                        view.appendChild(iconWrap);
                    }
                },
                onEnter: function () { startSearch(); }
            });
            return;
        }
        card.use(CardView);
        card.use({
            onEnter: function () { openVideo(video); },
            onFocus: function () {
                if (video.background && window.Lampa && Lampa.Background) {
                    Lampa.Background.change(video.background);
                }
            }
        });
    }

    function hgLoadSectionUrl(basePath, page, badgeMode, callback) {
        page = parseInt(page, 10) || 1;
        var sep = basePath.indexOf('?') !== -1 ? '&' : '?';
        var url = 'https://huangguodrama.ai' + basePath + (page > 1 ? (sep + 'page=' + page) : '');
        hgFetchHtml(url, function (err, html) {
            if (err || !html) return callback(err || new Error('empty section'), []);
            var cards = hgParseCatalogHtml(html);
            if (badgeMode === 'zh') {
                for (var i = 0; i < cards.length; i++) {
                    var hasZh = /[\u4e00-\u9fff]/.test(cards[i].title);
                    cards[i].badge = hasZh ? 'ZH · Озвучка' : 'ZH/EN · Полная';
                    cards[i].page_url = 'https://huangguodrama.ai/en/' + cards[i].hg_kind + '/' + cards[i].id + '/';
                }
            }
            callback(null, cards);
        });
    }

    function hgLoadLibrary(page, callback) {
        if (typeof page === 'function') {
            callback = page;
            page = 1;
        }
        hgLoadSectionUrl('/en/drama-library/', page, 'zh', callback);
    }

    function openMore(more, title) {
        if (!more) return;
        Lampa.Activity.push({
            component: 'huangguo_section',
            title: title || tr('hg_title', MENU_TITLE),
            hg_path: more.path || '/en/drama-library/',
            hg_badge: more.badgeMode || '',
            url: '',
            page: 1
        });
    }

    function setupLine(line) {
        line.use({
            onMore: function (data) {
                if (data && data.more) openMore(data.more, data.title);
            },
            onInstance: setupCard
        });
    }

    function buildHgShelfDefs() {
        var loc = hgLocalePrefix();
        if (loc === 'ru') {
            return [
                { title: tr('hg_shelf_main', 'Короткие дорамы (6/40 Free · 9:16)'), path: '/ru/', morePath: '/ru/library/', badgeMode: '' },
                { title: 'Русская библиотека (все доступные)', path: '/ru/library/', morePath: '/ru/library/', badgeMode: '' },
                { title: 'Новинки', path: '/ru/?sort=new', morePath: '/ru/?sort=new', badgeMode: '' },
                { title: 'Китайские дорамы', path: '/ru/category/chinese/', morePath: '/ru/category/chinese/', badgeMode: '' },
                { title: 'Полные карточки · Озвучка ZH / Китайский оригинал', path: '/en/drama-library/', morePath: '/en/drama-library/', badgeMode: 'zh' }
            ];
        }
        return [
            { title: tr('hg_shelf_main', 'Short Dramas (6/40 Free · 9:16)'), path: '/en/', morePath: '/en/drama-library/', badgeMode: '' },
            { title: 'Full Drama Library (ZH / EN)', path: '/en/drama-library/', morePath: '/en/drama-library/', badgeMode: 'zh' }
        ];
    }

    function CatalogPage(object) {
        var queue = [];
        var comp = Lampa.Maker.make('Main', object);

        function loadBatch(defs, done) {
            if (!defs || !defs.length) return done([]);
            var lines = new Array(defs.length);
            var pending = defs.length;
            var finished = false;
            function finish() {
                if (finished) return;
                finished = true;
                var out = [];
                for (var i = 0; i < lines.length; i++) {
                    if (lines[i] && lines[i].results && lines[i].results.length) out.push(lines[i]);
                }
                done(out);
            }
            for (var i = 0; i < defs.length; i++) {
                (function (def, idx) {
                    hgLoadSectionUrl(def.path, 1, def.badgeMode, function (err, cards) {
                        if (!err && cards && cards.length) {
                            lines[idx] = {
                                title: def.title,
                                results: cards,
                                total_pages: 2,
                                more: { path: def.morePath || def.path, badgeMode: def.badgeMode }
                            };
                        }
                        pending--;
                        if (pending <= 0) finish();
                    });
                })(defs[i], i);
            }
        }

        comp.use({
            onCreate: function () {
                var self = this;
                checkAgeGate(function () {
                    var searchCard = { is_search: true, title: tr('hg_search', 'Поиск'), params: { module: getCardModules() } };
                    queue = buildHgShelfDefs();
                    var initial = queue.splice(0, 3);
                    loadBatch(initial, function (lines) {
                        var out = [{ title: tr('hg_search', 'Поиск'), results: [searchCard] }];
                        var recent = getRecentList();
                        if (recent.length) {
                            for (var r = 0; r < recent.length; r++) recent[r].params = { module: getCardModules() };
                            out.push({
                                title: tr('hg_recent', 'Недавно просмотренное'),
                                results: recent.slice(0, 20),
                                total_pages: 1,
                                more: { path: '__recent__', badgeMode: '' }
                            });
                        }
                        out = out.concat(lines);
                        if (out.length > 1) self.build(out);
                        else self.empty();
                    });
                });
            },
            onNext: function (resolve, reject) {
                if (!queue.length) return reject();
                var nextDefs = queue.splice(0, 3);
                loadBatch(nextDefs, function (lines) {
                    if (lines.length) resolve(lines);
                    else reject();
                });
            },
            onInstance: setupLine
        });
        return comp;
    }

    var SCROLL_PAUSE_MS = 500;

    function bindCategoryScroll(comp, loadFn, state) {
        var pendingNext = null;
        function flushLoaded(instance) {
            if (!instance) return;
            instance.limit_view = 20;
            if (typeof instance.emit === 'function') {
                while (instance.loaded && instance.loaded.length) instance.emit('pushLoaded');
            }
        }
        function syncPageHeader(instance) {
            if (!instance) return;
            var loadedPage = Math.max(1, state.currentPage - 1);
            if (!state.hasMore) {
                instance.total_pages = loadedPage;
                if (instance.object) instance.object.page = loadedPage;
            } else {
                instance.total_pages = 1000;
                if (instance.object) instance.object.page = loadedPage;
            }
            if (typeof instance.emit === 'function') instance.emit('scroll');
        }
        function runPendingNext() {
            if (!pendingNext || state.loading) return;
            var p = pendingNext;
            pendingNext = null;
            if (!state.hasMore) { syncPageHeader(p.instance); if (p.reject) p.reject(); return; }
            loadFn(function (data) {
                p.resolve(data); flushLoaded(p.instance); syncPageHeader(p.instance); runPendingNext();
            }, function () {
                state.hasMore = false; state.loading = false; syncPageHeader(p.instance); if (p.reject) p.reject();
            });
        }
        comp.use({
            onCreate: function () {
                var self = this;
                self.limit_view = 20;
                loadFn(function (data) {
                    self.limit_view = 20; self.build(data); flushLoaded(self); syncPageHeader(self);
                }, function () { self.empty(); });
            },
            onNext: function (resolve, reject) {
                var self = this;
                self.limit_view = 20;
                if (self.loaded && self.loaded.length) flushLoaded(self);
                if (!state.hasMore) { syncPageHeader(self); if (reject) reject(); return; }
                if (state.loading) {
                    if (self.object) self.object.page = Math.max(1, state.currentPage - 1);
                    pendingNext = { resolve: resolve, reject: reject, instance: self };
                    return;
                }
                loadFn(function (data) {
                    resolve(data); flushLoaded(self); syncPageHeader(self); runPendingNext();
                }, function () {
                    state.hasMore = false; state.loading = false; syncPageHeader(self); if (reject) reject();
                });
            },
            onInstance: setupCard
        });
    }

    function SectionPage(object) {
        object.params = { items: { cols: 4 } };
        var comp = Lampa.Maker.make('Category', object, function (mod) {
            return mod.toggle(mod.MASK.base, 'Pagination');
        });
        var path = (object && object.hg_path) || '/en/drama-library/';
        var badgeMode = (object && object.hg_badge) || '';
        var seen = {};
        var state = { currentPage: 1, hasMore: true, loading: false };
        function loadChunk(done, fail) {
            if (state.loading || !state.hasMore) return fail();
            state.loading = true;
            var pageToLoad = state.currentPage;
            var pause = pageToLoad > 1 ? (SCROLL_PAUSE_MS + Math.floor(Math.random() * 180)) : 0;
            setTimeout(function () {
                if (path === '__recent__') {
                    var rec = getRecentList();
                    for (var r = 0; r < rec.length; r++) rec[r].params = { module: getCardModules() };
                    state.loading = false;
                    state.hasMore = false;
                    if (!rec.length) return fail();
                    state.currentPage = 2;
                    return done({ results: rec, total_pages: 1 });
                }
                hgLoadSectionUrl(path, pageToLoad, badgeMode, function (err, cards) {
                    state.loading = false;
                    if (err || !cards || !cards.length) { state.hasMore = false; return fail(); }
                    var fresh = [];
                    for (var i = 0; i < cards.length; i++) {
                        if (!seen[cards[i].id]) { seen[cards[i].id] = true; fresh.push(cards[i]); }
                    }
                    state.currentPage = pageToLoad + 1;
                    state.hasMore = fresh.length > 0 && pageToLoad < 50;
                    if (!fresh.length) return fail();
                    done({ results: fresh, total_pages: state.hasMore ? 1000 : pageToLoad });
                });
            }, pause);
        }
        bindCategoryScroll(comp, loadChunk, state);
        return comp;
    }

    function SearchPage(object) {
        var comp = Lampa.Maker.make('Category', object);
        comp.use({
            onCreate: function () {
                var self = this;
                hgSearch(object.query, function (err, cards) {
                    if (!err && cards && cards.length) self.build({ results: cards, total_pages: 1 });
                    else self.empty();
                });
            },
            onInstance: setupCard
        });
        return comp;
    }

    function addMenu() {
        var title = tr('hg_title', MENU_TITLE);
        var sort = Lampa.Storage.get('menu_sort', []);
        var migrated = Lampa.Storage.get('hg_menu_bottom_v1', false);
        var idx = sort.indexOf(title);
        if (!migrated && idx >= 0) {
            sort.splice(idx, 1);
            idx = -1;
            Lampa.Storage.set('hg_menu_bottom_v1', true);
        }
        if (idx < 0) {
            sort.push(title);
            Lampa.Storage.set('menu_sort', sort);
        }
        Lampa.Menu.addButton(ICON_MENU, title, openCatalog);
    }

    function addSettings() {
        if (!window.Lampa || !Lampa.SettingsApi) return;
        Lampa.SettingsApi.addComponent({
            component: 'huangguo',
            name: tr('hg_title', MENU_TITLE),
            icon: ICON_MENU
        });
        Lampa.SettingsApi.addParam({
            component: 'huangguo',
            param: { name: 'huangguo_proxy', type: 'input', values: '', default: DEFAULT_PROXY },
            field: {
                name: tr('hg_proxy_name', 'CORS-прокси (для Web)'),
                description: tr('hg_proxy_descr', 'Используется только в браузере; на Android TV напрямую')
            }
        });
        Lampa.SettingsApi.addParam({
            component: 'huangguo',
            param: {
                name: AGE_GATE_KEY,
                type: 'select',
                values: {
                    '': 'Спросить при следующем входе',
                    allow: '18+ подтверждено',
                    deny: 'Заблокировано (<18)'
                },
                default: ''
            },
            field: {
                name: 'Возрастной контроль (18+)',
                description: 'Сохранённый ответ опроса возраста; пока ответ сохранён, баннер больше не показывается'
            },
            onChange: function (val) {
                setAgeGateStatus(val);
            }
        });
    }

    function init() {
        initLang();
        installHistoryIsolation();
        var style = document.createElement('style');
        style.textContent = STYLE;
        document.head.appendChild(style);
        Lampa.Component.add('huangguo_main', CatalogPage);
        Lampa.Component.add('huangguo_section', SectionPage);
        Lampa.Component.add('huangguo_search', SearchPage);
        addMenu();
        addSettings();
    }

    function start() {
        if (!window.Lampa || !Lampa.Listener || !Lampa.Maker) return setTimeout(start, 50);
        if (window.appready) return init();
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') init();
        });
    }

    window.__huangguo_adapter = {
        version: PLUGIN_VERSION,
        svc: SVC_NAME,
        shouldPrioritizeRuAudio: shouldPrioritizeRuAudio,
        hgLocalePrefix: hgLocalePrefix,
        hgParseCatalogHtml: hgParseCatalogHtml,
        hgLoadCatalog: hgLoadCatalog,
        hgSearch: hgSearch,
        hgResolveStream: hgResolveStream,
        getAgeGateStatus: getAgeGateStatus,
        setAgeGateStatus: setAgeGateStatus,
        checkAgeGate: checkAgeGate,
        getRecentList: getRecentList,
        saveRecentCard: saveRecentCard,
        isAllowedHost: isAllowedHost,
        safeHttpUrl: safeHttpUrl,
        sanitizeText: sanitizeText,
        esc: esc
    };

    start();
})();
