(function () {
    'use strict';

    if (window.aiscenix_lampa_plugin) return;
    window.aiscenix_lampa_plugin = true;

    var PLUGIN_VERSION = '1.0.0';
    var SVC_NAME = 'aiscenix';
    var MENU_TITLE = 'Aiscenix AI';
    var HISTORY_SOURCE = 'aiscenix';
    var RECENT_KEY = 'ax_recent_v1';
    var RECENT_LIMIT = 20;
    var DEFAULT_PROXY = '';
    var TIMEOUT = 15000;
    var THROTTLE_MS = 350;
    var SCROLL_PAUSE_MS = 450;
    var MAX_HTML_SIZE = 1048576;
    var play_lock_until = 0;

    var SB_BASE = 'https://teqkhqmxjuwuwnnfczmr.supabase.co';
    var SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRlcWtocW14anV3dXdubmZjem1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM0OTM4MDksImV4cCI6MjA5OTA2OTgwOX0.tgEhzscHFJMo0gs3o6YQFae_GRUS4ZvAOx9owMXV04A';

    var ALLOWED_HOSTS = [
        'teqkhqmxjuwuwnnfczmr.supabase.co',
        'aiscenix.com',
        'du4zrvwy3vtek.cloudfront.net',
        'd2ol7oe51mr4n9.cloudfront.net'
    ];
    var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

    var ICON_MENU = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><polygon points="12,3 21,19 3,19" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="14" r="2.2" fill="currentColor"/></svg>';
    var ICON_SEARCH = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';

    var STYLE = [
        '.items-line .card--aiscenix { width: 21em; }',
        '.card--aiscenix .card__view { padding-bottom: 56.25%; margin-bottom: 0.7em; }',
        '.card--aiscenix .card__img { object-fit: cover; }',
        '.card--aiscenix .card__title { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.3; max-height: 2.6em; }',
        '.card__ax-badge { position: absolute; left: 0.6em; bottom: 0.6em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(0, 0, 0, 0.78); font-size: 0.78em; font-weight: 700; line-height: 1.2; color: #fff; }',
        '.card__ax-badge--free { position: absolute; right: 0.6em; top: 0.6em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(24, 144, 255, 0.9); font-size: 0.74em; font-weight: 700; color: #fff; }',
        '.card--ax-search .card__view { background: rgba(255, 255, 255, 0.08); }',
        '.card--ax-search .card__img { display: none !important; }',
        '.card--ax-search svg { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 3em; height: 3em; opacity: 0.8; }',
        '@media screen and (max-width: 480px) { .items-line .card--aiscenix { width: 18em; } }'
    ].join('\n');

    var LANG = {
        ax_title: { ru: 'Aiscenix AI', uk: 'Aiscenix AI', be: 'Aiscenix AI', en: 'Aiscenix AI' },
        ax_search: { ru: 'Поиск', uk: 'Пошук', be: 'Пошук', en: 'Search' },
        ax_search_hint: { ru: 'Поиск ИИ-фильмов и сериалов Aiscenix', uk: 'Пошук ШІ-фільмів і серіалів Aiscenix', be: 'Пошук ШІ-фільмаў і серыялаў Aiscenix', en: 'Search Aiscenix AI series & movies' },
        ax_search_empty: { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', be: 'Нічога не знойдзена', en: 'Nothing found' },
        ax_recent: { ru: 'Недавно просмотренное', uk: 'Нещодавно переглянуте', be: 'Нядаўна прагледзенае', en: 'Recently Watched' },
        ax_all_new: { ru: 'Новинки / Все видео', uk: 'Новинки / Усі відео', be: 'Навінкі / Усе відэа', en: 'New / All Videos' },
        ax_popular: { ru: 'Популярное на Aiscenix', uk: 'Популярне на Aiscenix', be: 'Папулярнае на Aiscenix', en: 'Popular on Aiscenix' },
        ax_movies: { ru: 'Полнометражные ИИ-фильмы', uk: 'Повнометражні ШІ-фільми', be: 'Поўнаметражныя ШІ-фільмы', en: 'AI Feature Movies' },
        ax_series: { ru: 'ИИ-сериалы (бесплатные серии)', uk: 'ШІ-серіали (безкоштовні серії)', be: 'ШІ-серыялы (бясплатныя серыі)', en: 'AI Series (Free Episodes)' },
        ax_shorts: { ru: 'ИИ-короткометражки', uk: 'ШІ-короткометражки', be: 'ШІ-кароткаметражкі', en: 'AI Shorts' },
        ax_g_scifi: { ru: 'Фантастика (Sci-Fi)', uk: 'Фантастика (Sci-Fi)', be: 'Фантастыка (Sci-Fi)', en: 'Sci-Fi' },
        ax_g_thriller: { ru: 'Триллер', uk: 'Трилер', be: 'Трылер', en: 'Thriller' },
        ax_g_drama: { ru: 'Драма', uk: 'Драма', be: 'Драма', en: 'Drama' },
        ax_g_animation: { ru: 'Анимация', uk: 'Анімація', be: 'Анімацыя', en: 'Animation' },
        ax_g_horror: { ru: 'Ужасы', uk: 'Жахи', be: 'Жахі', en: 'Horror' },
        ax_g_action: { ru: 'Экшен', uk: 'Екшн', be: 'Экшн', en: 'Action' },
        ax_g_fantasy: { ru: 'Фэнтези', uk: 'Фентезі', be: 'Фэнтэзі', en: 'Fantasy' },
        ax_g_mystery: { ru: 'Детектив / Мистика', uk: 'Детектив / Містика', be: 'Дэтэктыў / Містыка', en: 'Mystery' },
        ax_g_doc: { ru: 'Документальное', uk: 'Документальне', be: 'Дакументальнае', en: 'Documentary' },
        ax_g_comedy: { ru: 'Комедия', uk: 'Комедія', be: 'Камедыя', en: 'Comedy' },
        ax_g_faith: { ru: 'Христианская вера', uk: 'Християнська віра', be: 'Хрысціянская вера', en: 'Christian Faith' },
        ax_g_war: { ru: 'Военное', uk: 'Військове', be: 'Ваеннае', en: 'War' },
        ax_g_family: { ru: 'Семейное', uk: 'Сімейне', be: 'Сямейнае', en: 'Family' },
        ax_g_adventure: { ru: 'Приключения', uk: 'Пригоди', be: 'Прыгоды', en: 'Adventure' },
        ax_g_experimental: { ru: 'Экспериментальное', uk: 'Експериментальне', be: 'Эксперыментальнае', en: 'Experimental' },
        ax_g_slice: { ru: 'Повседневность', uk: 'Повсякденність', be: 'Паўсядзённасць', en: 'Slice of Life' },
        ax_g_romance: { ru: 'Мелодрама', uk: 'Мелодрама', be: 'Меладрама', en: 'Romance' },
        ax_g_noir: { ru: 'Нуар / Криминал', uk: 'Нуар / Кримінал', be: 'Нуар / Крымінал', en: 'Noir & Crime' },
        ax_stream_fail: { ru: 'Aiscenix: не удалось получить поток', uk: 'Aiscenix: не вдалося отримати потік', be: 'Aiscenix: не ўдалося атрымаць паток', en: 'Aiscenix: stream unavailable' },
        ax_proxy_name: { ru: 'CORS-прокси (для Web)', uk: 'CORS-проксі (для Web)', be: 'CORS-проксі (для Web)', en: 'CORS Proxy (Desktop Web)' },
        ax_proxy_descr: { ru: 'Используется только в браузере; на Android TV работает напрямую', uk: 'Використовується лише в браузері; на Android TV працює напряму', be: 'Выкарыстоўваецца толькі ў браўзеры; на Android TV працуе наўпрост', en: 'Desktop browser only; Android TV runs directly' },
        ax_ep_word: { ru: 'Сер.', uk: 'Сер.', be: 'Сер.', en: 'Ep.' },
        ax_free_badge: { ru: 'FREE', uk: 'FREE', be: 'FREE', en: 'FREE' }
    };

    var GENRE_SHELVES = [
        { key: 'ax_g_scifi', genre: 'Sci-Fi' },
        { key: 'ax_g_animation', genre: 'Animation' },
        { key: 'ax_g_drama', genre: 'Drama' },
        { key: 'ax_g_fantasy', genre: 'Fantasy' },
        { key: 'ax_g_thriller', genre: 'Thriller' },
        { key: 'ax_g_action', genre: 'Action' },
        { key: 'ax_g_mystery', genre: 'Mystery' },
        { key: 'ax_g_faith', genre: 'Christian Faith' },
        { key: 'ax_g_war', genre: 'War' },
        { key: 'ax_g_family', genre: 'Family' },
        { key: 'ax_g_doc', genre: 'Documentary' },
        { key: 'ax_g_horror', genre: 'Horror' },
        { key: 'ax_g_adventure', genre: 'Adventure' },
        { key: 'ax_g_experimental', genre: 'Experimental' },
        { key: 'ax_g_slice', genre: 'Slice of Life' },
        { key: 'ax_g_comedy', genre: 'Comedy' },
        { key: 'ax_g_romance', genre: 'Romance' },
        { key: 'ax_g_noir', genre: 'Noir' }
    ];

    var catalog_cache = null;
    var catalog_ts = 0;
    var catalog_inflight = [];
    var card_modules = null;
    var api_queue = [];
    var api_busy = false;
    var api_last_ts = 0;
    var search_req_id = 0;

    function initLang() {
        if (window.Lampa && Lampa.Lang && Lampa.Lang.add) {
            Lampa.Lang.add(LANG);
        }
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
        raw = String(raw || 'ru').toLowerCase().slice(0, 2);
        return (raw === 'ru' || raw === 'uk' || raw === 'be' || raw === 'en') ? raw : 'en';
    }

    function shouldPrioritizeRuAudio() {
        var l = getLampaLang();
        return l === 'ru' || l === 'uk' || l === 'be';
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

    function parseJsonSafe(raw) {
        if (raw == null || raw === '') return null;
        if (typeof raw === 'object') return raw;
        var s = String(raw);
        if (s.length > MAX_HTML_SIZE) s = s.substring(0, MAX_HTML_SIZE);
        try { return JSON.parse(s); } catch (e) { return null; }
    }

    function isTvOrAndroid() {
        try {
            if (window.Lampa && Lampa.Platform) {
                if (Lampa.Platform.is && (Lampa.Platform.is('android') || Lampa.Platform.tv())) return true;
            }
        } catch (e) {}
        return /Android|SmartTV|Tizen|Web0S|AFT|BRAVIA|TX92|lampa_client/i.test(navigator.userAgent || '');
    }

    // --- Единая изоляция истории Lampa + локальный раздел «Недавно просмотренное» ---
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
        var item = {
            id: String(card.id),
            slug: String(card.slug || ''),
            source: HISTORY_SOURCE,
            title: sanitizeText(card.title || card.name || ''),
            name: sanitizeText(card.title || card.name || ''),
            description: sanitizeText(card.description || ''),
            img: safeHttpUrl(card.img || card.poster || ''),
            poster: safeHttpUrl(card.poster || card.img || ''),
            background: safeHttpUrl(card.background || card.poster || card.img || ''),
            format: String(card.format || 'series'),
            genres: Array.isArray(card.genres) ? card.genres.slice(0, 4) : [],
            rating: String(card.rating || ''),
            episode_count: parseInt(card.episode_count, 10) || 0,
            badge: String(card.badge || '')
        };
        var list = getRecentList();
        var out = [item];
        for (var i = 0; i < list.length; i++) {
            if (list[i] && String(list[i].id) !== item.id) out.push(list[i]);
            if (out.length >= RECENT_LIMIT) break;
        }
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.set) {
                Lampa.Storage.set(RECENT_KEY, out);
            }
        } catch (e) {}
    }

    function purgeGlobalFavoriteHistory() {
        try {
            if (!window.Lampa || !Lampa.Storage || !Lampa.Storage.get) return;
            var fav = Lampa.Storage.get('favorite', null);
            if (!fav || typeof fav !== 'object') return;
            var cards = Array.isArray(fav.card) ? fav.card : [];
            var ownIds = {};
            var keepIds = {};
            var i;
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
                    var cid = String(fav[hk][i]);
                    if (ownIds[cid]) { changed = true; continue; }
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

        if (window.Lampa && Lampa.Favorite && typeof Lampa.Favorite.add === 'function' && !Lampa.Favorite.add.__axWrapped) {
            var prevAdd = Lampa.Favorite.add;
            var wrappedAdd = function (where, card) {
                if (card && card.source === HISTORY_SOURCE && (where === 'history' || where === 'viewed' || where === 'continued')) {
                    if (where === 'history') saveRecentCard(card);
                    return;
                }
                return prevAdd.apply(this, arguments);
            };
            wrappedAdd.__axWrapped = true;
            Lampa.Favorite.add = wrappedAdd;
        }
        purgeGlobalFavoriteHistory();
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

    function enqueueApi(taskFn) {
        api_queue.push(taskFn);
        runApiQueue();
    }

    function runApiQueue() {
        if (api_busy || !api_queue.length) return;
        var wait = Math.max(0, THROTTLE_MS - (Date.now() - api_last_ts));
        if (wait > 0) {
            setTimeout(runApiQueue, wait);
            return;
        }
        api_busy = true;
        api_last_ts = Date.now();
        var task = api_queue.shift();
        task(function () {
            api_busy = false;
            runApiQueue();
        });
    }

    function getProxyBase() {
        var p = '';
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                p = Lampa.Storage.get('aiscenix_proxy', '') || '';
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

    function xhrJson(method, url, headers, bodyStr, callback) {
        var xhr;
        var done = false;
        function finish(err, text) {
            if (done) return;
            done = true;
            callback(err, text);
        }
        try { xhr = new XMLHttpRequest(); } catch (e) { return finish(e, null); }
        try {
            xhr.open(method, url, true);
            xhr.timeout = TIMEOUT;
            if (headers) {
                for (var k in headers) {
                    if (Object.prototype.hasOwnProperty.call(headers, k)) {
                        try { xhr.setRequestHeader(k, headers[k]); } catch (eh) {}
                    }
                }
            }
        } catch (e2) { return finish(e2, null); }
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;
            if (xhr.status >= 200 && xhr.status < 300) finish(null, xhr.responseText || '');
            else finish(new Error('HTTP ' + xhr.status), null);
        };
        xhr.onerror = function () { finish(new Error('network'), null); };
        xhr.ontimeout = function () { finish(new Error('timeout'), null); };
        try { xhr.send(bodyStr || null); } catch (e3) { finish(e3, null); }
    }

    function axRequest(method, pathOrUrl, bodyObj, callback) {
        var fullUrl = /^https?:\/\//i.test(pathOrUrl) ? pathOrUrl : (SB_BASE + pathOrUrl);
        if (!isAllowedHost(fullUrl)) return callback(new Error('disallowed host'), null);

        var headers = {
            'apikey': SB_ANON,
            'Authorization': 'Bearer ' + SB_ANON
        };
        var bodyStr = null;
        if (bodyObj != null) {
            headers['Content-Type'] = 'application/json';
            bodyStr = JSON.stringify(bodyObj);
        }

        enqueueApi(function (release) {
            function done(err, json) {
                release();
                callback(err, json);
            }

            function viaProxy() {
                var pUrl = buildProxyUrl(fullUrl);
                if (!pUrl || pUrl === fullUrl) return done(new Error('no proxy'), null);
                xhrJson(method, pUrl, headers, bodyStr, function (err, text) {
                    if (err) return done(err, null);
                    var json = parseJsonSafe(text);
                    done(json ? null : new Error('bad json'), json);
                });
            }

            if (isTvOrAndroid() && window.Lampa && Lampa.Reguest) {
                try {
                    var net = new Lampa.Reguest();
                    net.timeout(TIMEOUT);
                    net.native(fullUrl, function (raw) {
                        var json = parseJsonSafe(raw);
                        if (json) return done(null, json);
                        viaProxy();
                    }, function () {
                        xhrJson(method, fullUrl, headers, bodyStr, function (err, text) {
                            if (!err && text) {
                                var j2 = parseJsonSafe(text);
                                if (j2) return done(null, j2);
                            }
                            viaProxy();
                        });
                    }, bodyStr, { headers: headers, dataType: 'text' });
                    return;
                } catch (e) {}
            }

            xhrJson(method, fullUrl, headers, bodyStr, function (err, text) {
                if (!err && text) {
                    var json = parseJsonSafe(text);
                    if (json) return done(null, json);
                }
                viaProxy();
            });
        });
    }

    function getCardModules() {
        if (!card_modules && window.Lampa && Lampa.Card && Lampa.Card.module) {
            card_modules = Lampa.Card.module('Card');
        }
        return card_modules;
    }

    function axToCard(item) {
        if (!item || !item.id || !UUID_RE.test(String(item.id))) return null;
        var title = sanitizeText(item.title || item.slug || item.id);
        var poster = safeHttpUrl(item.cover_image_url || item.poster_url || '');
        if (poster && !isAllowedHost(poster)) poster = '';
        var hero = safeHttpUrl(item.hero_image_url || poster);
        if (hero && !isAllowedHost(hero)) hero = poster;
        var epCount = parseInt(item.episode_count, 10) || 1;
        var fmt = String(item.format || 'series').toLowerCase();
        var badge = fmt === 'movie' ? 'MOVIE' : (fmt === 'short' ? 'SHORT' : (epCount + ' ' + tr('ax_ep_word', 'Ep.')));
        return {
            id: String(item.id),
            slug: String(item.slug || ''),
            source: HISTORY_SOURCE,
            title: title,
            name: title,
            description: sanitizeText(item.description || ''),
            img: poster,
            poster: poster,
            background: hero || poster,
            format: fmt,
            genres: Array.isArray(item.genres) ? item.genres : [],
            rating: sanitizeText(item.rating || ''),
            episode_count: epCount,
            view_count: parseInt(item.view_count, 10) || 0,
            created_at: String(item.created_at || ''),
            badge: badge,
            params: { module: getCardModules() }
        };
    }

    function axLoadCatalog(callback) {
        if (catalog_cache && (Date.now() - catalog_ts < 5 * 60 * 1000)) {
            return callback(null, catalog_cache.slice());
        }
        catalog_inflight.push(callback);
        if (catalog_inflight.length > 1) return;

        var path = '/rest/v1/series?select=id,slug,title,description,genres,rating,format,poster_url,cover_image_url,hero_image_url,episode_count,view_count,created_at&is_published=eq.true&order=view_count.desc&limit=150';
        axRequest('GET', path, null, function (err, json) {
            var cbs = catalog_inflight.slice();
            catalog_inflight = [];
            if (err || !Array.isArray(json)) {
                for (var i = 0; i < cbs.length; i++) cbs[i](err || new Error('catalog failed'), []);
                return;
            }
            var cards = [];
            for (var j = 0; j < json.length; j++) {
                var c = axToCard(json[j]);
                if (c) cards.push(c);
            }
            catalog_cache = cards;
            catalog_ts = Date.now();
            for (var k = 0; k < cbs.length; k++) cbs[k](null, cards.slice());
        });
    }

    function filterCardsByDef(cards, def) {
        var out = [];
        var i;
        for (i = 0; i < cards.length; i++) {
            var c = cards[i];
            if (def.format && c.format !== def.format) continue;
            if (def.genre) {
                var hasG = false;
                for (var g = 0; g < c.genres.length; g++) {
                    if (String(c.genres[g]).toLowerCase() === def.genre.toLowerCase()) { hasG = true; break; }
                }
                if (!hasG) continue;
            }
            out.push(c);
        }
        if (def.sort === 'date_desc') {
            out.sort(function (a, b) {
                return String(b.created_at || '').localeCompare(String(a.created_at || ''));
            });
        }
        return out;
    }

    function axSearch(query, callback) {
        query = String(query || '').replace(/^\s+|\s+$/g, '').toLowerCase();
        if (!query) return callback(null, []);
        axLoadCatalog(function (err, cards) {
            if (err) return callback(err, []);
            var out = [];
            for (var i = 0; i < cards.length; i++) {
                var c = cards[i];
                var hay = (c.title + ' ' + c.description + ' ' + c.genres.join(' ')).toLowerCase();
                if (hay.indexOf(query) !== -1) out.push(c);
            }
            callback(null, out);
        });
    }

    function axResolveSeriesStreams(card, callback) {
        if (!card || !card.id || !UUID_RE.test(String(card.id))) {
            return callback(new Error('invalid series id'), null);
        }
        var epPath = '/rest/v1/episodes?select=id,series_id,number,title,description,runtime_minutes,is_free&series_id=eq.' +
            encodeURIComponent(card.id) + '&is_free=eq.true&order=number.asc';
        axRequest('GET', epPath, null, function (err, eps) {
            if (err || !Array.isArray(eps) || !eps.length) {
                return callback(err || new Error('no free episodes'), null);
            }
            var firstEp = eps[0];
            axRequest('POST', '/functions/v1/video-url', { episodeId: firstEp.id }, function (err2, res) {
                var streamUrl = safeHttpUrl(res && (res.url || res.hlsUrl || res.signedUrl));
                if (err2 || !streamUrl || !isAllowedHost(streamUrl)) {
                    return callback(err2 || new Error('video-url failed'), null);
                }
                callback(null, { url: streamUrl, episodes: eps, firstEp: firstEp });
            });
        });
    }

    function playEpisodeDirect(card, ep, allEps) {
        axRequest('POST', '/functions/v1/video-url', { episodeId: ep.id }, function (err, res) {
            var u = safeHttpUrl(res && (res.url || res.hlsUrl || res.signedUrl));
            if (err || !u || !isAllowedHost(u)) {
                play_lock_until = 0;
                if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show(tr('ax_stream_fail', 'Aiscenix: поток недоступен'));
                }
                return;
            }
            saveRecentCard(card);
            var title = card.title + (allEps && allEps.length > 1 ? (' · ' + tr('ax_ep_word', 'Ep.') + ' ' + ep.number) : '');
            Lampa.Player.play({
                url: u,
                title: title,
                subtitles: []
            });
            disableDefaultSubtitles();
        });
    }

    function playDirect(video) {
        if (!video || !video.id) return;
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 4500;

        axResolveSeriesStreams(video, function (err, res) {
            if (!err && res && res.url && window.Lampa && Lampa.Player) {
                saveRecentCard(video);
                var eps = res.episodes || [];
                var mainTitle = video.title + (eps.length > 1 ? (' · ' + tr('ax_ep_word', 'Ep.') + ' ' + (res.firstEp.number || 1)) : '');

                if (eps.length > 1 && window.Lampa && Lampa.Select && Lampa.Select.show && eps.length <= 12) {
                    // Запускаем первую бесплатную серию сразу, а при нескольких сериях даём удобный выбор эпизода
                    Lampa.Player.play({
                        url: res.url,
                        title: mainTitle,
                        subtitles: []
                    });
                    if (Lampa.Player.playlist) {
                        var plist = [];
                        for (var i = 0; i < eps.length; i++) {
                            (function (ep, idx) {
                                plist.push({
                                    title: video.title + ' · ' + tr('ax_ep_word', 'Ep.') + ' ' + (ep.number || (idx + 1)) + (ep.title ? (' — ' + sanitizeText(ep.title)) : ''),
                                    url: idx === 0 ? res.url : '',
                                    subtitles: [],
                                    onPlay: idx === 0 ? null : function () {
                                        playEpisodeDirect(video, ep, eps);
                                    }
                                });
                            })(eps[i], i);
                        }
                        try { Lampa.Player.playlist(plist); } catch (e) {}
                    }
                } else {
                    Lampa.Player.play({
                        url: res.url,
                        title: mainTitle,
                        subtitles: []
                    });
                }
                disableDefaultSubtitles();
                return;
            }
            play_lock_until = 0;
            if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                Lampa.Noty.show(tr('ax_stream_fail', 'Aiscenix: не удалось получить поток'));
            }
        });
    }

    function openVideo(video) {
        if (!video || !video.id) return;
        var epsCount = parseInt(video.episode_count, 10) || 1;
        if ((epsCount > 1 || video.format === 'series') && window.Lampa && Lampa.Select && Lampa.Select.show) {
            // Запрашиваем бесплатные эпизоды: если >1 бесплатной серии, даём выбор серии прямо перед стартом
            var epPath = '/rest/v1/episodes?select=id,series_id,number,title,description,runtime_minutes,is_free&series_id=eq.' +
                encodeURIComponent(video.id) + '&is_free=eq.true&order=number.asc';
            axRequest('GET', epPath, null, function (err, eps) {
                if (!err && Array.isArray(eps) && eps.length > 1) {
                    var items = [];
                    for (var i = 0; i < eps.length; i++) {
                        items.push({
                            title: tr('ax_ep_word', 'Ep.') + ' ' + (eps[i].number || (i + 1)) + (eps[i].title ? (' · ' + sanitizeText(eps[i].title)) : ''),
                            ep: eps[i]
                        });
                    }
                    Lampa.Select.show({
                        title: video.title,
                        items: items,
                        onSelect: function (item) {
                            if (item && item.ep) playEpisodeDirect(video, item.ep, eps);
                        },
                        onBack: function () {
                            try { Lampa.Controller.toggle('content'); } catch (e) {}
                        }
                    });
                    return;
                }
                playDirect(video);
            });
            return;
        }
        playDirect(video);
    }

    function startSearch() {
        if (!window.Lampa || !Lampa.Input) return;
        Lampa.Input.edit({
            title: tr('ax_search', 'Поиск') + ' ' + MENU_TITLE,
            value: '',
            free: true,
            nosave: true
        }, function (value) {
            value = String(value || '').replace(/^\s+|\s+$/g, '');
            if (!value) return;
            Lampa.Activity.push({
                component: 'aiscenix_search',
                title: tr('ax_search', 'Поиск') + ': ' + value,
                query: value,
                url: '',
                page: 1
            });
        });
    }

    function openCatalog() {
        Lampa.Activity.push({
            component: 'aiscenix_main',
            title: tr('ax_title', MENU_TITLE),
            url: '',
            page: 1
        });
    }

    var CardView = {
        onCreate: function () {
            this.html.classList.add('card--aiscenix');
            var data = this.data;
            var view = this.html.querySelector('.card__view');
            if (view) {
                if (data.badge) {
                    var b = document.createElement('div');
                    b.className = 'card__ax-badge';
                    b.textContent = data.badge;
                    view.appendChild(b);
                }
                var fb = document.createElement('div');
                fb.className = 'card__ax-badge--free';
                fb.textContent = tr('ax_free_badge', 'FREE');
                view.appendChild(fb);
            }
            var age = this.html.querySelector('.card__age');
            if (age && data.rating) age.textContent = data.rating;
        }
    };

    function setupCard(card, video) {
        if (video.is_search) {
            card.use({
                onCreate: function () {
                    this.html.classList.add('card--aiscenix', 'card--ax-search');
                    var view = this.html.querySelector('.card__view');
                    if (view) {
                        var img = view.querySelector('.card__img');
                        if (img && img.parentNode) img.parentNode.removeChild(img);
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

    function openMore(more, title) {
        if (!more || !more.def) return;
        Lampa.Activity.push({
            component: 'aiscenix_section',
            title: title || MENU_TITLE,
            ax_def: more.def,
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

    function buildShelfDefs() {
        var defs = [
            { id: 'all_new', title: tr('ax_all_new', 'Новинки / Все видео'), sort: 'date_desc', limit: 60 },
            { id: 'popular', title: tr('ax_popular', 'Популярное на Aiscenix'), sort: 'views', limit: 60 },
            { id: 'shorts', title: tr('ax_shorts', 'ИИ-короткометражки'), format: 'short', sort: 'date_desc', limit: 60 },
            { id: 'movies', title: tr('ax_movies', 'Полнометражные ИИ-фильмы'), format: 'movie', sort: 'date_desc' },
            { id: 'series', title: tr('ax_series', 'ИИ-сериалы (бесплатные серии)'), format: 'series', sort: 'date_desc' }
        ];
        for (var i = 0; i < GENRE_SHELVES.length; i++) {
            defs.push({
                id: 'g_' + GENRE_SHELVES[i].genre,
                title: tr(GENRE_SHELVES[i].key, GENRE_SHELVES[i].genre),
                genre: GENRE_SHELVES[i].genre,
                sort: 'date_desc'
            });
        }
        return defs;
    }

    function CatalogPage(object) {
        var queue = [];
        var comp = Lampa.Maker.make('Main', object);
        var defs = buildShelfDefs();

        function buildLinesFromCards(allCards, listDefs) {
            var lines = [];
            for (var i = 0; i < listDefs.length; i++) {
                var filtered = filterCardsByDef(allCards, listDefs[i]);
                if (filtered.length) {
                    lines.push({
                        title: listDefs[i].title,
                        results: filtered.slice(0, listDefs[i].limit || 30),
                        more: { def: listDefs[i] },
                        params: { items: { mapping: 'line' } }
                    });
                }
            }
            return lines;
        }

        comp.use({
            onCreate: function () {
                var self = this;
                this.activity.loader(true);
                queue = defs.slice(5);

                var rows = [{
                    title: tr('ax_search', 'Поиск'),
                    results: [{
                        id: 'ax_search',
                        is_search: true,
                        title: tr('ax_search', 'Поиск'),
                        name: tr('ax_search', 'Поиск'),
                        params: { module: getCardModules() }
                    }],
                    params: { items: { mapping: 'line' } }
                }];

                var recent = getRecentList();
                if (recent.length) {
                    for (var r = 0; r < recent.length; r++) recent[r].params = { module: getCardModules() };
                    rows.push({
                        title: tr('ax_recent', 'Недавно просмотренное'),
                        results: recent.slice(0, 20),
                        more: { def: { id: 'recent', is_recent: true, title: tr('ax_recent', 'Недавно просмотренное') } },
                        params: { items: { mapping: 'line' } }
                    });
                }

                axLoadCatalog(function (err, cards) {
                    self.activity.loader(false);
                    var firstLines = err ? [] : buildLinesFromCards(cards, defs.slice(0, 5));
                    var merged = rows.concat(firstLines);
                    self.build(merged);
                    if (!firstLines.length && queue.length) {
                        var extraLines = err ? [] : buildLinesFromCards(cards, queue.splice(0, 5));
                        if (extraLines.length && typeof self.append === 'function') self.append(extraLines);
                    }
                });
            },
            onNext: function (resolve, reject) {
                if (!queue.length) return reject();
                var nextDefs = queue.splice(0, 4);
                axLoadCatalog(function (err, cards) {
                    if (err) return reject();
                    var lines = buildLinesFromCards(cards, nextDefs);
                    if (lines.length) resolve(lines);
                    else if (queue.length) {
                        var moreLines = buildLinesFromCards(cards, queue.splice(0, 4));
                        if (moreLines.length) resolve(moreLines); else reject();
                    } else reject();
                });
            },
            onInstance: setupLine
        });

        return comp;
    }

    function bindCategoryScroll(comp, loadFn, state) {
        function flushLoaded(instance) {
            if (!instance || !instance.rows || !instance.rows.length) return;
            if (typeof instance.emit === 'function') instance.emit('scroll');
        }
        function syncPageHeader(instance) {
            try {
                if (instance && typeof instance.render === 'function') {
                    var root = instance.render(true);
                    var head = root && root.querySelector('.category-full__title');
                    if (head && state.baseTitle) head.textContent = state.baseTitle + ' · ' + state.page;
                }
            } catch (e) {}
            if (instance && typeof instance.emit === 'function') instance.emit('scroll');
        }
        function runPendingNext() {
            if (state.loading || !state.pendingNext) return;
            var nextCb = state.pendingNext;
            state.pendingNext = null;
            state.loading = true;
            loadFn(function (data) {
                state.loading = false;
                nextCb.resolve(data);
            }, function () {
                state.loading = false;
                nextCb.reject();
            });
        }
        comp.use({
            onCreate: function () {
                var self = this;
                this.activity.loader(true);
                loadFn(function (data) {
                    self.build(data);
                    flushLoaded(self);
                }, function () { self.empty(); });
            },
            onNext: function (resolve, reject) {
                var self = this;
                if (state.done || state.page >= state.total) return reject();
                var cb = {
                    resolve: function (data) {
                        resolve(data);
                        syncPageHeader(self);
                        if (state.pendingNext) setTimeout(runPendingNext, 60);
                    },
                    reject: reject
                };
                if (state.loading) { state.pendingNext = cb; return; }
                state.loading = true;
                loadFn(function (data) { state.loading = false; cb.resolve(data); }, function () { state.loading = false; cb.reject(); });
            },
            onInstance: setupCard
        });
    }

    function SectionPage(object) {
        var comp = Lampa.Maker.make('Category', object, function (mod) {
            if (mod && mod.MASK && mod.MASK.base && typeof mod.toggle === 'function') {
                mod.toggle(mod.MASK.base, 'Pagination');
            }
        });
        var def = object.ax_def || { id: 'popular', title: MENU_TITLE };
        var state = { page: 0, total: 1, done: false, loading: false, pendingNext: null, baseTitle: object.title || def.title || MENU_TITLE };
        var perPage = 20;

        function loadChunk(done, fail) {
            if (state.done) return fail();
            function emitSlice(all) {
                if (!all || !all.length) { state.done = true; return fail(); }
                state.total = Math.max(1, Math.ceil(all.length / perPage));
                var start = state.page * perPage;
                var slice = all.slice(start, start + perPage);
                if (!slice.length) { state.done = true; return fail(); }
                state.page++;
                if (state.page >= state.total) state.done = true;
                done({ results: slice, total_pages: state.total });
            }
            if (def.is_recent) {
                var rec = getRecentList();
                for (var r = 0; r < rec.length; r++) rec[r].params = { module: getCardModules() };
                return emitSlice(rec);
            }
            setTimeout(function () {
                axLoadCatalog(function (err, cards) {
                    if (err) return fail();
                    emitSlice(filterCardsByDef(cards, def));
                });
            }, state.page > 0 ? SCROLL_PAUSE_MS : 0);
        }

        bindCategoryScroll(comp, loadChunk, state);
        return comp;
    }

    function SearchPage(object) {
        var comp = Lampa.Maker.make('Category', object);
        comp.use({
            onCreate: function () {
                var self = this;
                this.activity.loader(true);
                axSearch(object.query, function (err, cards) {
                    if (!err && cards && cards.length) self.build({ results: cards, total_pages: 1 });
                    else self.empty();
                });
            },
            onInstance: setupCard
        });
        return comp;
    }

    function installSearchProtection() {
        if (!window.Lampa || !Lampa.Search) return;
        function normalize(source) {
            if (source && typeof source.search === 'function' && !source.onSearch) source.onSearch = source.search;
            return source;
        }
        if (typeof Lampa.Search.addSource === 'function' && !Lampa.Search.addSource.__ax) {
            var origAdd = Lampa.Search.addSource;
            var wrapped = function (source) {
                return origAdd.call(this, normalize(source));
            };
            wrapped.__ax = true;
            Lampa.Search.addSource = wrapped;
        }
    }

    function addSearchSource() {
        if (!window.Lampa || !Lampa.Search || !Lampa.Search.addSource) return;
        installSearchProtection();
        var reqSeq = 0;
        Lampa.Search.addSource({
            title: tr('ax_title', MENU_TITLE),
            search: function (params, oncomplite) {
                var q = String((params && params.query) || '').replace(/^\s+|\s+$/g, '');
                var seq = ++reqSeq;
                if (!q) return oncomplite([]);
                axSearch(q, function (err, cards) {
                    if (seq !== reqSeq) return;
                    oncomplite(err || !cards ? [] : cards.slice(0, 20));
                });
            },
            onCancel: function () { reqSeq++; },
            onMore: function (params, close) { if (close) close(); },
            onBack: function () {},
            onSelect: function (params, close) {
                if (close) close();
                if (params && params.element) openVideo(params.element);
            }
        });
    }

    function addMenu() {
        var title = tr('ax_title', MENU_TITLE);
        var sort = Lampa.Storage.get('menu_sort', []);
        var migrated = Lampa.Storage.get('ax_menu_bottom_v1', false);
        var idx = sort.indexOf(title);
        if (!migrated && idx >= 0) {
            sort.splice(idx, 1);
            idx = -1;
            Lampa.Storage.set('ax_menu_bottom_v1', true);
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
            component: 'aiscenix',
            name: tr('ax_title', MENU_TITLE),
            icon: ICON_MENU
        });
        Lampa.SettingsApi.addParam({
            component: 'aiscenix',
            param: { name: 'aiscenix_proxy', type: 'input', values: '', default: DEFAULT_PROXY },
            field: {
                name: tr('ax_proxy_name', 'CORS-прокси (для Web)'),
                description: tr('ax_proxy_descr', 'Используется только в браузере; на Android TV работает напрямую')
            }
        });
    }

    function init() {
        initLang();
        installHistoryIsolation();

        var style = document.createElement('style');
        style.textContent = STYLE;
        document.head.appendChild(style);

        Lampa.Component.add('aiscenix_main', CatalogPage);
        Lampa.Component.add('aiscenix_section', SectionPage);
        Lampa.Component.add('aiscenix_search', SearchPage);

        addMenu();
        addSettings();
        addSearchSource();
    }

    function start() {
        if (!window.Lampa || !Lampa.Listener || !Lampa.Maker) return setTimeout(start, 50);
        if (window.appready) return init();
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') init();
        });
    }

    window.__aiscenix_adapter = {
        version: PLUGIN_VERSION,
        svc: SVC_NAME,
        shouldPrioritizeRuAudio: shouldPrioritizeRuAudio,
        axToCard: axToCard,
        axSearch: axSearch,
        axResolveSeriesStreams: axResolveSeriesStreams,
        getRecentList: getRecentList,
        saveRecentCard: saveRecentCard,
        isAllowedHost: isAllowedHost,
        safeHttpUrl: safeHttpUrl,
        sanitizeText: sanitizeText
    };

    try { installSearchProtection(); } catch (e) {}
    start();
})();
