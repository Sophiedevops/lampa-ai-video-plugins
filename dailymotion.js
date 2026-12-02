(function () {
    'use strict';

    if (window.dailymotion_lampa_plugin) return;
    window.dailymotion_lampa_plugin = true;

    var PLUGIN_VERSION = '1.1.0';
    var SVC_NAME = 'dailymotion';
    var MENU_TITLE = 'Dailymotion';
    var HISTORY_SOURCE = 'dailymotion';
    var RECENT_KEY = 'dm_recent_v1';
    var RECENT_LIMIT = 20;
    var DEFAULT_PROXY = '';
    var TIMEOUT = 15000;
    var THROTTLE_MS = 280;

    var ALLOWED_HOSTS = [
        'dailymotion.com',
        'dmcdn.net',
        'dailymotion.net',
        'dmxleo.com'
    ];
    var RU_LANGS = ['ru', 'uk', 'be'];
    var ID_RE = /^[a-zA-Z0-9]+$/;

    var API_BASE = 'https://api.dailymotion.com/videos';
    var FIELDS = 'id,title,description,duration,thumbnail_480_url,thumbnail_720_url,created_time,views_total,language,owner.screenname';

    var DM_CHANNELS = [
        { id: 'shortfilms', titleKey: 'dm_ch_shortfilms', fallback: 'Кино и фильмы' },
        { id: 'tv',         titleKey: 'dm_ch_tv',         fallback: 'ТВ и сериалы' },
        { id: 'fun',        titleKey: 'dm_ch_fun',        fallback: 'Юмор и развлечения' },
        { id: 'music',      titleKey: 'dm_ch_music',      fallback: 'Музыка' },
        { id: 'sport',      titleKey: 'dm_ch_sport',      fallback: 'Спорт' },
        { id: 'news',       titleKey: 'dm_ch_news',       fallback: 'Новости' },
        { id: 'videogames', titleKey: 'dm_ch_videogames', fallback: 'Игры' },
        { id: 'kids',       titleKey: 'dm_ch_kids',       fallback: 'Детям' },
        { id: 'tech',       titleKey: 'dm_ch_tech',       fallback: 'Технологии' },
        { id: 'auto',       titleKey: 'dm_ch_auto',       fallback: 'Авто' },
        { id: 'animals',    titleKey: 'dm_ch_animals',    fallback: 'Животные' },
        { id: 'travel',     titleKey: 'dm_ch_travel',     fallback: 'Путешествия' },
        { id: 'lifestyle',  titleKey: 'dm_ch_lifestyle',  fallback: 'Стиль жизни' },
        { id: 'school',     titleKey: 'dm_ch_school',     fallback: 'Образование' }
    ];

    var RU_SHELVES = [
        { titleKey: 'dm_shelf_ru_dub', fallback: 'Русская озвучка: фильмы и сериалы', extra: { search: 'русская озвучка фильм', sort: 'relevance' } },
        { titleKey: 'dm_shelf_ru_pop', fallback: 'Популярное на русском', extra: { sort: 'visited' } },
        { titleKey: 'dm_shelf_ru_new', fallback: 'Новинки на русском', extra: { sort: 'recent' } }
    ];

    var EN_SHELVES = [
        { titleKey: 'dm_shelf_trending', fallback: 'Trending', extra: { sort: 'trending' } },
        { titleKey: 'dm_shelf_popular', fallback: 'Most Visited', extra: { sort: 'visited' } },
        { titleKey: 'dm_shelf_recent', fallback: 'Recent', extra: { sort: 'recent' } }
    ];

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

    var ICON_MENU = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="4" stroke="currentColor" stroke-width="2"/><path d="M10 8.5v7l6-3.5-6-3.5z" fill="currentColor"/></svg>';
    var ICON_SEARCH = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';

    var STYLE = [
        '.items-line .card--dailymotion { width: 21em; }',
        '.card--dailymotion .card__view { padding-bottom: 56.25%; margin-bottom: 0.7em; }',
        '.card--dailymotion .card__img { object-fit: cover; }',
        '.card--dailymotion .card__title { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.3; max-height: 2.6em; }',
        '.card--dailymotion .card__age { margin-top: 0.35em; font-size: 0.9em; opacity: 0.6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
        '.card__dm-badge { position: absolute; right: 0.6em; bottom: 0.6em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(0, 0, 0, 0.78); font-size: 0.85em; font-weight: 600; line-height: 1.2; color: #fff; }',
        '.card__dm-ru { position: absolute; left: 0.6em; bottom: 0.6em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(0, 102, 220, 0.92); font-size: 0.8em; font-weight: 700; line-height: 1.2; color: #fff; }',
        '.card--dm-search .card__view { background: rgba(255, 255, 255, 0.08); }',
        '.card--dm-search svg { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 3em; height: 3em; opacity: 0.8; }',
        '.dm-watch { padding: 0 1.5em 3em; }',
        '.dm-watch__inner { margin: 0 auto; max-width: 72em; }',
        '.dm-watch__player { position: relative; padding-top: 56.25%; background: #000; border-radius: 1em; overflow: hidden; }',
        '.dm-watch__player iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }',
        '.dm-watch__title { margin-top: 0.8em; font-size: 1.5em; font-weight: 600; }',
        '@media screen and (max-width: 480px) { .items-line .card--dailymotion { width: 18em; } }'
    ].join('\n');

    var LANG = {
        dm_title: { ru: 'Dailymotion', uk: 'Dailymotion', en: 'Dailymotion', be: 'Dailymotion' },
        dm_search: { ru: 'Поиск', uk: 'Пошук', en: 'Search', be: 'Пошук' },
        dm_search_hint: { ru: 'Введите запрос для поиска в Dailymotion', uk: 'Введіть запит для пошуку в Dailymotion', en: 'Search videos on Dailymotion', be: 'Увядзіце запыт для пошуку ў Dailymotion' },
        dm_search_empty: { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', en: 'Nothing found', be: 'Нічога не знойдзена' },
        dm_shelf_ru_dub: { ru: 'Русская озвучка: фильмы и сериалы', uk: 'Російська озвучка: фільми та серіали', en: 'Russian Dub', be: 'Руская агучка: фільмы і серыялы' },
        dm_shelf_ru_pop: { ru: 'Популярное на русском', uk: 'Популярне російською', en: 'Popular (RU)', be: 'Папулярнае па-руску' },
        dm_shelf_ru_new: { ru: 'Новинки на русском', uk: 'Новинки російською', en: 'New (RU)', be: 'Навінкі па-руску' },
        dm_shelf_ru_doc: { ru: 'Документальное и шоу на русском', uk: 'Документальне та шоу російською', en: 'Docs & Shows (RU)', be: 'Дакументальнае і шоу' },
        dm_shelf_trending: { ru: 'В тренде', uk: 'У тренді', en: 'Trending', be: 'У трэндзе' },
        dm_shelf_popular: { ru: 'Популярное', uk: 'Популярне', en: 'Most Visited', be: 'Папулярнае' },
        dm_shelf_recent: { ru: 'Новинки', uk: 'Новинки', en: 'Recent', be: 'Навінкі' },
        dm_ch_shortfilms: { ru: 'Кино и фильмы', uk: 'Кіно та фільми', en: 'Movies', be: 'Кіно і фільмы' },
        dm_ch_tv: { ru: 'ТВ и сериалы', uk: 'ТБ та серіали', en: 'TV & Series', be: 'ТБ і серыялы' },
        dm_ch_fun: { ru: 'Юмор и развлечения', uk: 'Гумор та розваги', en: 'Comedy & Entertainment', be: 'Гумар і забавы' },
        dm_ch_music: { ru: 'Музыка', uk: 'Музика', en: 'Music', be: 'Музыка' },
        dm_ch_sport: { ru: 'Спорт', uk: 'Спорт', en: 'Sports', be: 'Спорт' },
        dm_ch_news: { ru: 'Новости', uk: 'Новини', en: 'News', be: 'Навіны' },
        dm_ch_videogames: { ru: 'Игры', uk: 'Ігри', en: 'Gaming', be: 'Гульні' },
        dm_ch_kids: { ru: 'Детям', uk: 'Дітям', en: 'Kids', be: 'Дзецям' },
        dm_ch_tech: { ru: 'Технологии', uk: 'Технології', en: 'Tech', be: 'Тэхналогіі' },
        dm_ch_auto: { ru: 'Авто', uk: 'Авто', en: 'Cars', be: 'Аўто' },
        dm_ch_animals: { ru: 'Животные', uk: 'Тварини', en: 'Animals', be: 'Жывёлы' },
        dm_ch_travel: { ru: 'Путешествия', uk: 'Подорожі', en: 'Travel', be: 'Падарожжы' },
        dm_ch_lifestyle: { ru: 'Стиль жизни', uk: 'Стиль життя', en: 'Lifestyle', be: 'Стыль жыцця' },
        dm_ch_school: { ru: 'Образование', uk: 'Освіта', en: 'Education', be: 'Адукацыя' },
        dm_stream_fail: { ru: 'Dailymotion: поток недоступен', uk: 'Dailymotion: потік недоступний', en: 'Dailymotion: stream unavailable', be: 'Dailymotion: паток недаступны' },
        dm_recent: { ru: 'Недавно просмотренное', uk: 'Нещодавно переглянуте', en: 'Recently Watched', be: 'Нядаўна прагледзенае' },
        dm_proxy_name: { ru: 'CORS-прокси (для Web)', uk: 'CORS-проксі (для Web)', en: 'CORS Proxy (Desktop Web)', be: 'CORS-проксі (для Web)' },
        dm_proxy_descr: { ru: 'Используется только в браузере для /player/metadata; на Android TV напрямую', uk: 'Використовується лише в браузері; на Android TV напряму', en: 'Used on Desktop Web only; Android TV connects directly', be: 'Выкарыстоўваецца толькі ў браўзеры; на Android TV напрамую' }
    };

    var api_queue = [];
    var api_busy = false;
    var api_last_ts = 0;
    var play_lock_until = 0;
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

    function parseJsonSafe(raw) {
        if (raw == null || raw === '') return null;
        if (typeof raw === 'object') return raw;
        try { return JSON.parse(String(raw)); } catch (e) { return null; }
    }

    function isTvOrAndroid() {
        try {
            if (window.Lampa && Lampa.Platform) {
                if (Lampa.Platform.is && (Lampa.Platform.is('android') || Lampa.Platform.tv())) return true;
            }
        } catch (e) {}
        return /Android|TV|SmartTV|Web0S|Tizen/i.test(navigator.userAgent || '');
    }

    function formatDuration(sec) {
        sec = parseInt(sec, 10) || 0;
        if (sec <= 0) return '';
        var h = Math.floor(sec / 3600);
        var m = Math.floor((sec % 3600) / 60);
        var s = sec % 60;
        var ss = s < 10 ? '0' + s : '' + s;
        if (h > 0) return h + ':' + (m < 10 ? '0' + m : '' + m) + ':' + ss;
        return m + ':' + ss;
    }

    function scoreRuAudio(card) {
        if (!card) return 0;
        var score = 0;
        if (card.language === 'ru') score += 1000;
        var text = ((card.title || '') + ' ' + (card.description || '')).toLowerCase();
        if (text.indexOf('\u0440\u0443\u0441\u0441\u043a\u0430\u044f \u043e\u0437\u0432\u0443\u0447\u043a\u0430') >= 0) score += 300;
        if (text.indexOf('\u043e\u0437\u0432\u0443\u0447\u043a\u0430') >= 0) score += 200;
        if (text.indexOf('\u043d\u0430 \u0440\u0443\u0441\u0441\u043a\u043e\u043c') >= 0) score += 100;
        if (/[\u0430-\u044f\u0451]/.test(text)) score += 20;
        return score;
    }

    function sortByLangPriority(cards) {
        if (!cards || !cards.length) return cards || [];
        if (!shouldPrioritizeRuAudio()) return cards;
        var tmp = new Array(cards.length);
        for (var i = 0; i < cards.length; i++) {
            tmp[i] = { c: cards[i], s: scoreRuAudio(cards[i]), i: i };
        }
        tmp.sort(function (a, b) {
            if (b.s !== a.s) return b.s - a.s;
            return a.i - b.i;
        });
        var out = new Array(cards.length);
        for (var k = 0; k < tmp.length; k++) out[k] = tmp[k].c;
        return out;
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
        var wait = THROTTLE_MS - (Date.now() - api_last_ts);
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
                p = Lampa.Storage.get('dailymotion_proxy', '') || '';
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

    function dmFetchJson(url, useProxyFallback, callback) {
        if (!isAllowedHost(url)) return callback(new Error('disallowed host'), null);

        enqueueApi(function (release) {
            function done(err, json) {
                release();
                callback(err, json);
            }

            if (isTvOrAndroid() && window.Lampa && Lampa.Reguest) {
                try {
                    var net = new Lampa.Reguest();
                    net.timeout(TIMEOUT);
                    net.native(url, function (raw) {
                        var json = parseJsonSafe(raw);
                        if (json) return done(null, json);
                        done(new Error('dm native bad json'), null);
                    }, function () {
                        done(new Error('dm native fail'), null);
                    }, false, {
                        dataType: 'text',
                        headers: { 'Referer': 'https://www.dailymotion.com/' }
                    });
                    return;
                } catch (e) {}
            }

            xhrGet(url, function (err, text) {
                if (!err) {
                    var json = parseJsonSafe(text);
                    if (json) return done(null, json);
                }
                if (!useProxyFallback) return done(err || new Error('dm fetch fail'), null);

                xhrGet(buildProxyUrl(url), function (err2, text2) {
                    if (err2) return done(err2, null);
                    var json2 = parseJsonSafe(text2);
                    if (!json2) return done(new Error('dm proxy bad json'), null);
                    done(null, json2);
                });
            });
        });
    }

    function dmApiUrl(extraParams) {
        var params = ['fields=' + encodeURIComponent(FIELDS), 'limit=20'];
        if (shouldPrioritizeRuAudio()) {
            params.push('languages=ru');
        } else {
            // Для en не применяем русскую фильтрацию
            var lang = getLampaLang();
            if (lang === 'en') params.push('languages=en');
        }
        if (extraParams) {
            for (var k in extraParams) {
                if (Object.prototype.hasOwnProperty.call(extraParams, k)) {
                    params.push(k + '=' + encodeURIComponent(extraParams[k]));
                }
            }
        }
        return API_BASE + '?' + params.join('&');
    }

    function getCardModules() {
        if (!card_modules && window.Lampa && Lampa.Card && Lampa.Card.module) {
            card_modules = Lampa.Card.module('Card');
        }
        return card_modules;
    }

    function dmToCard(item) {
        if (!item || !item.id || !ID_RE.test(String(item.id))) return null;
        var poster = safeHttpUrl(item.thumbnail_720_url || item.thumbnail_480_url || '');
        if (poster && !isAllowedHost(poster)) poster = '';
        var cleanTitle = sanitizeText(item.title || item.id) || String(item.id);
        var card = {
            id: String(item.id),
            dm_id: String(item.id),
            source: HISTORY_SOURCE,
            title: cleanTitle,
            name: cleanTitle,
            description: sanitizeText(item.description || ''),
            img: poster,
            poster: poster,
            background: poster,
            language: sanitizeText(item.language || ''),
            duration: parseInt(item.duration, 10) || 0,
            channel: sanitizeText(item['owner.screenname'] || ''),
            params: { module: getCardModules() }
        };
        card.ru_audio = scoreRuAudio(card) >= 1000;
        return card;
    }

    function dmSearch(query, page, callback) {
        query = String(query || '').replace(/^\s+|\s+$/g, '');
        if (!query) return callback(null, []);
        page = parseInt(page, 10) || 1;
        var url = dmApiUrl({ search: query, page: page });
        dmFetchJson(url, false, function (err, json) {
            if (err || !json || !json.list) return callback(err, []);
            var cards = [];
            for (var i = 0; i < json.list.length; i++) {
                var c = dmToCard(json.list[i]);
                if (c) cards.push(c);
            }
            callback(null, sortByLangPriority(cards));
        });
    }

    function dmBuildEmbedUrl(id) {
        if (!id || !ID_RE.test(String(id))) return '';
        // subtitles-enable=0 отключает субтитры по умолчанию в iframe-плеере
        return 'https://geo.dailymotion.com/player.html?video=' + encodeURIComponent(id) + '&mute=0&subtitles-enable=0';
    }

    // Не кэшируем sec= токен (живёт ~5-10 мин) — всегда запрашиваем свежий HLS
    function dmResolveStream(card, callback) {
        var id = card && (card.dm_id || card.id);
        if (!id || !ID_RE.test(String(id))) return callback(new Error('invalid dm id'), null);
        var embed = dmBuildEmbedUrl(id);
        var metaUrl = 'https://www.dailymotion.com/player/metadata/video/' + encodeURIComponent(id);

        dmFetchJson(metaUrl, true, function (err, json) {
            if (!err && json && json.qualities && json.qualities.auto && json.qualities.auto.length) {
                var m3u8 = safeHttpUrl(json.qualities.auto[0].url || '');
                if (m3u8 && isAllowedHost(m3u8)) {
                    return callback(null, { url: m3u8, embed: embed, type: 'hls', id: id });
                }
            }
            callback(null, { url: '', embed: embed, type: 'embed', id: id });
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
        var id = String(card.dm_id || card.id);
        var item = {
            id: id,
            dm_id: id,
            source: HISTORY_SOURCE,
            title: sanitizeText(card.title || card.name || id),
            name: sanitizeText(card.title || card.name || id),
            description: sanitizeText(card.description || ''),
            img: safeHttpUrl(card.img || card.poster || ''),
            poster: safeHttpUrl(card.poster || card.img || ''),
            background: safeHttpUrl(card.background || card.poster || ''),
            language: sanitizeText(card.language || ''),
            duration: parseInt(card.duration, 10) || 0,
            channel: sanitizeText(card.channel || ''),
            ru_audio: !!card.ru_audio
        };
        var list = getRecentList();
        var out = [item];
        for (var i = 0; i < list.length; i++) {
            if (list[i] && String(list[i].dm_id || list[i].id) !== id) out.push(list[i]);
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
        if (window.Lampa && Lampa.Favorite && typeof Lampa.Favorite.add === 'function' && !Lampa.Favorite.add.__dmWrapped) {
            var prevAdd = Lampa.Favorite.add;
            var wrappedAdd = function (where, card) {
                if (card && card.source === HISTORY_SOURCE && (where === 'history' || where === 'viewed' || where === 'continued')) {
                    if (where === 'history') saveRecentCard(card);
                    return;
                }
                return prevAdd.apply(this, arguments);
            };
            wrappedAdd.__dmWrapped = true;
            Lampa.Favorite.add = wrappedAdd;
        }
        purgeGlobalFavoriteHistory();
    }

    function playDirect(video) {
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 5000;

        dmResolveStream(video, function (err, res) {
            if (!err && res && res.url && window.Lampa && Lampa.Player) {
                saveRecentCard(video);
                var playUrl = isTvOrAndroid() ? res.url : buildProxyUrl(res.url);
                Lampa.Player.play({
                    url: playUrl,
                    title: video.title,
                    subtitles: []
                });
                disableDefaultSubtitles();
                return;
            }
            play_lock_until = 0;
            if (res && res.embed && !isTvOrAndroid()) {
                saveRecentCard(video);
                Lampa.Activity.push({
                    component: 'dailymotion_watch',
                    title: video.title,
                    video: video,
                    embed: res.embed,
                    url: '',
                    page: 1
                });
                return;
            }
            if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                Lampa.Noty.show(tr('dm_stream_fail', 'Dailymotion: поток недоступен'));
            }
        });
    }

    function openVideo(video) {
        playDirect(video);
    }

    function startSearch() {
        if (!window.Lampa || !Lampa.Input) return;
        Lampa.Input.edit({
            title: tr('dm_search', 'Поиск') + ' Dailymotion',
            value: '',
            free: true,
            nosave: true
        }, function (value) {
            value = String(value || '').replace(/^\s+|\s+$/g, '');
            if (!value) return;
            Lampa.Activity.push({
                component: 'dailymotion_search',
                title: tr('dm_search', 'Поиск') + ': ' + value,
                query: value,
                url: '',
                page: 1
            });
        });
    }

    function openCatalog() {
        Lampa.Activity.push({
            component: 'dailymotion_main',
            title: tr('dm_title', MENU_TITLE),
            url: '',
            page: 1
        });
    }

    var CardView = {
        onCreate: function () {
            this.html.classList.add('card--dailymotion');
            var data = this.data;
            var view = this.html.querySelector('.card__view');
            if (view) {
                var durText = formatDuration(data.duration);
                if (durText) {
                    var badge = document.createElement('div');
                    badge.className = 'card__dm-badge';
                    badge.textContent = durText;
                    view.appendChild(badge);
                }
                if (shouldPrioritizeRuAudio() && data.ru_audio) {
                    var ruTag = document.createElement('div');
                    ruTag.className = 'card__dm-ru';
                    ruTag.textContent = 'RU';
                    view.appendChild(ruTag);
                }
            }
            var meta = this.html.querySelector('.card__age');
            if (meta && data.channel) meta.textContent = data.channel;
        }
    };

    function setupCard(card, video) {
        if (video.is_search) {
            card.use({
                onCreate: function () {
                    this.html.classList.add('card--dailymotion', 'card--dm-search');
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

    function openMore(more, title) {
        if (!more) return;
        var ex = more.extra || {};
        Lampa.Activity.push({
            component: 'dailymotion_section',
            title: title || tr('dm_title', MENU_TITLE),
            dm_channel: ex.channel || '',
            dm_sort: ex.sort || '',
            dm_search: ex.search || '',
            extra: ex,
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

    function buildDmShelfDefs() {
        var base = shouldPrioritizeRuAudio() ? RU_SHELVES : EN_SHELVES;
        var defs = [];
        var i;
        for (i = 0; i < base.length; i++) {
            defs.push({
                title: tr(base[i].titleKey, base[i].fallback),
                extra: base[i].extra
            });
        }
        for (i = 0; i < DM_CHANNELS.length; i++) {
            defs.push({
                title: tr(DM_CHANNELS[i].titleKey, DM_CHANNELS[i].fallback),
                extra: { channel: DM_CHANNELS[i].id, sort: 'visited' }
            });
        }
        return defs;
    }

    function loadDmSectionPage(extra, page, callback) {
        var params = {};
        if (extra) {
            for (var k in extra) {
                if (Object.prototype.hasOwnProperty.call(extra, k)) params[k] = extra[k];
            }
        }
        params.page = page || 1;
        dmFetchJson(dmApiUrl(params), false, function (err, json) {
            if (err || !json || !json.list) return callback(err, [], false);
            var cards = [];
            for (var j = 0; j < json.list.length; j++) {
                var c = dmToCard(json.list[j]);
                if (c) cards.push(c);
            }
            callback(null, sortByLangPriority(cards), !!json.has_more);
        });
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
                    loadDmSectionPage(def.extra, 1, function (err, cards) {
                        if (!err && cards && cards.length) {
                            lines[idx] = {
                                title: def.title,
                                results: cards,
                                total_pages: 2,
                                more: { extra: def.extra }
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
                var searchCard = {
                    is_search: true,
                    title: tr('dm_search', 'Поиск'),
                    params: { module: getCardModules() }
                };
                queue = buildDmShelfDefs();
                var initial = queue.splice(0, 3);
                loadBatch(initial, function (lines) {
                    var out = [{ title: tr('dm_search', 'Поиск'), results: [searchCard] }];
                    var recent = getRecentList();
                    if (recent.length) {
                        for (var r = 0; r < recent.length; r++) recent[r].params = { module: getCardModules() };
                        out.push({
                            title: tr('dm_recent', 'Недавно просмотренное'),
                            results: recent.slice(0, 20),
                            total_pages: 1,
                            more: { extra: { is_recent: true } }
                        });
                    }
                    out = out.concat(lines);
                    if (out.length > 1) self.build(out);
                    else self.empty();
                });
            },
            onNext: function (resolve, reject) {
                if (!queue.length) return reject();
                var nextDefs = queue.splice(0, 3);
                loadBatch(nextDefs, function (lines) {
                    if (lines.length) resolve(lines);
                    else if (queue.length) {
                        var moreDefs = queue.splice(0, 3);
                        loadBatch(moreDefs, function (l2) {
                            if (l2.length) resolve(l2);
                            else reject();
                        });
                    } else reject();
                });
            },
            onInstance: setupLine
        });
        return comp;
    }

    function resolveSectionExtra(object) {
        if (object && object.extra && (object.extra.channel || object.extra.search || object.extra.sort)) {
            return object.extra;
        }
        var ex = {};
        if (object && object.dm_channel) ex.channel = object.dm_channel;
        if (object && object.dm_sort) ex.sort = object.dm_sort;
        if (object && object.dm_search) ex.search = object.dm_search;
        if (!ex.channel && !ex.search && object && object.title) {
            var tLow = String(object.title).toLowerCase();
            for (var i = 0; i < DM_CHANNELS.length; i++) {
                var ch = DM_CHANNELS[i];
                if (tr(ch.titleKey, ch.fallback).toLowerCase() === tLow || ch.fallback.toLowerCase() === tLow || ch.id === tLow) {
                    ex.channel = ch.id;
                    ex.sort = 'visited';
                    break;
                }
            }
        }
        return ex;
    }

    var SCROLL_PAUSE_MS = 450;

    // Движок бесконечного скролла 1-в-1 из vkvideo.js + антифрод мини-пауза между страницами
    function bindCategoryScroll(comp, loadFn, state) {
        var pendingNext = null;

        function flushLoaded(instance) {
            if (!instance) return;
            instance.limit_view = 20;
            if (typeof instance.emit === 'function') {
                while (instance.loaded && instance.loaded.length) {
                    instance.emit('pushLoaded');
                }
            }
        }

        function syncPageHeader(instance, totalOverride) {
            if (!instance) return;
            var loadedPage = Math.max(1, state.currentPage - 1);
            if (!state.hasMore || totalOverride) {
                instance.total_pages = totalOverride || loadedPage;
                if (instance.object) instance.object.page = instance.total_pages;
            } else {
                instance.total_pages = 1000;
                if (instance.object) instance.object.page = loadedPage;
            }
            if (typeof instance.emit === 'function') {
                instance.emit('scroll');
            }
        }

        function runPendingNext() {
            if (!pendingNext || state.loading) return;
            var p = pendingNext;
            pendingNext = null;
            if (!state.hasMore) {
                syncPageHeader(p.instance);
                if (p.reject) p.reject();
                return;
            }
            loadFn(function (data) {
                p.resolve(data);
                flushLoaded(p.instance);
                syncPageHeader(p.instance);
                runPendingNext();
            }, function () {
                state.hasMore = false;
                state.loading = false;
                syncPageHeader(p.instance);
                if (p.reject) p.reject();
            });
        }

        comp.use({
            onCreate: function () {
                var self = this;
                self.limit_view = 20;
                loadFn(function (data) {
                    self.limit_view = 20;
                    self.build(data);
                    flushLoaded(self);
                    syncPageHeader(self);
                }, function () {
                    self.empty();
                });
            },
            onNext: function (resolve, reject) {
                var self = this;
                self.limit_view = 20;
                if (self.loaded && self.loaded.length) flushLoaded(self);
                if (!state.hasMore) {
                    syncPageHeader(self);
                    if (reject) reject();
                    return;
                }
                if (state.loading) {
                    if (self.object) self.object.page = Math.max(1, state.currentPage - 1);
                    pendingNext = { resolve: resolve, reject: reject, instance: self };
                    return;
                }
                loadFn(function (data) {
                    resolve(data);
                    flushLoaded(self);
                    syncPageHeader(self);
                    runPendingNext();
                }, function () {
                    state.hasMore = false;
                    state.loading = false;
                    syncPageHeader(self);
                    if (reject) reject();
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
        var sectionExtra = resolveSectionExtra(object);
        var seen = {};
        var state = { currentPage: 1, hasMore: true, loading: false };

        function loadChunk(done, fail) {
            if (state.loading || !state.hasMore) return fail();
            state.loading = true;
            var pageToLoad = state.currentPage;
            var pause = pageToLoad > 1 ? (SCROLL_PAUSE_MS + Math.floor(Math.random() * 150)) : 0;

            setTimeout(function () {
                if (sectionExtra && sectionExtra.is_recent) {
                    var rec = getRecentList();
                    for (var r = 0; r < rec.length; r++) rec[r].params = { module: getCardModules() };
                    state.loading = false;
                    state.hasMore = false;
                    if (!rec.length) return fail();
                    state.currentPage = 2;
                    return done({ results: rec, total_pages: 1 });
                }
                loadDmSectionPage(sectionExtra, pageToLoad, function (err, cards, hasMore) {
                    state.loading = false;
                    if (err || !cards || !cards.length) {
                        state.hasMore = false;
                        return fail();
                    }
                    var fresh = [];
                    for (var i = 0; i < cards.length; i++) {
                        if (!seen[cards[i].id]) {
                            seen[cards[i].id] = true;
                            fresh.push(cards[i]);
                        }
                    }
                    state.currentPage = pageToLoad + 1;
                    state.hasMore = !!hasMore && pageToLoad < 100;
                    if (!fresh.length && state.hasMore) return loadChunk(done, fail);
                    if (!fresh.length) return fail();
                    done({ results: fresh, total_pages: state.hasMore ? 1000 : pageToLoad });
                });
            }, pause);
        }

        bindCategoryScroll(comp, loadChunk, state);
        return comp;
    }

    function SearchPage(object) {
        object.params = { items: { cols: 4 } };
        var comp = Lampa.Maker.make('Category', object, function (mod) {
            return mod.toggle(mod.MASK.base, 'Pagination');
        });
        var seen = {};
        var state = { currentPage: 1, hasMore: true, loading: false };

        function loadChunk(done, fail) {
            if (state.loading || !state.hasMore) return fail();
            state.loading = true;
            var pageToLoad = state.currentPage;
            var pause = pageToLoad > 1 ? (SCROLL_PAUSE_MS + Math.floor(Math.random() * 150)) : 0;

            setTimeout(function () {
                dmSearch(object.query, pageToLoad, function (err, cards) {
                    state.loading = false;
                    if (err || !cards || !cards.length) {
                        state.hasMore = false;
                        return fail();
                    }
                    var fresh = [];
                    for (var i = 0; i < cards.length; i++) {
                        if (!seen[cards[i].id]) {
                            seen[cards[i].id] = true;
                            fresh.push(cards[i]);
                        }
                    }
                    state.currentPage = pageToLoad + 1;
                    state.hasMore = cards.length >= 10 && pageToLoad < 100;
                    if (!fresh.length) return fail();
                    done({ results: fresh, total_pages: state.hasMore ? 1000 : pageToLoad });
                });
            }, pause);
        }

        bindCategoryScroll(comp, loadChunk, state);
        return comp;
    }

    function WatchPage(object) {
        this.html = document.createElement('div');
        this.html.className = 'dm-watch';
        this.iframe = null;
        this.object = object;
    }

    WatchPage.prototype.create = function () {
        var inner = document.createElement('div');
        inner.className = 'dm-watch__inner';
        var playerBox = document.createElement('div');
        playerBox.className = 'dm-watch__player';
        var iframe = document.createElement('iframe');
        iframe.setAttribute('allowfullscreen', 'true');
        iframe.setAttribute('allow', 'autoplay; fullscreen');
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
        var embedUrl = safeHttpUrl(this.object.embed || '');
        if (!isAllowedHost(embedUrl)) embedUrl = 'about:blank';
        iframe.src = embedUrl;
        this.iframe = iframe;
        playerBox.appendChild(iframe);
        var titleEl = document.createElement('div');
        titleEl.className = 'dm-watch__title';
        titleEl.textContent = (this.object.video && this.object.video.title) || this.object.title || '';
        inner.appendChild(playerBox);
        inner.appendChild(titleEl);
        this.html.appendChild(inner);
        this.activity.loader(false);
    };

    WatchPage.prototype.start = function () {
        Lampa.Controller.add('content', {
            toggle: function () {},
            back: function () { Lampa.Activity.backward(); }
        });
        Lampa.Controller.toggle('content');
    };

    WatchPage.prototype.killFrame = function () {
        if (this.iframe) {
            try { this.iframe.src = 'about:blank'; } catch (e) {}
            if (this.iframe.parentNode) this.iframe.parentNode.removeChild(this.iframe);
            this.iframe = null;
        }
    };

    WatchPage.prototype.pause = function () {};
    WatchPage.prototype.stop = function () { this.killFrame(); };
    WatchPage.prototype.destroy = function () { this.killFrame(); };
    WatchPage.prototype.render = function (js) { return js ? this.html : $(this.html); };

    function installSearchProtection() {
        if (!window.Lampa || !Lampa.Search) return;
        function normalize(source) {
            if (!source || typeof source !== 'object') return source;
            if (!source.params || typeof source.params !== 'object') source.params = {};
            return source;
        }
        if (typeof Lampa.Search.addSource === 'function' && !Lampa.Search.addSource.__dm) {
            var orig = Lampa.Search.addSource;
            var wrapped = function (source) {
                normalize(source);
                return orig.apply(this, arguments);
            };
            wrapped.__dm = true;
            Lampa.Search.addSource = wrapped;
        }
    }

    function addSearchSource() {
        installSearchProtection();
        if (!window.Lampa || !Lampa.Search || !Lampa.Search.addSource) return;
        var title = tr('dm_title', MENU_TITLE);
        var reqSeq = 0;

        Lampa.Search.addSource({
            title: title,
            params: {
                save: true,
                lazy: true,
                start_typing: tr('dm_search_hint', 'Введите запрос для поиска в Dailymotion'),
                nofound: tr('dm_search_empty', 'Ничего не найдено')
            },
            search: function (params, oncomplite) {
                var q = (params && params.query ? String(params.query) : '').replace(/^\s+|\s+$/g, '');
                var id = ++reqSeq;
                if (!q) return oncomplite([]);
                dmSearch(q, 1, function (err, cards) {
                    if (id !== reqSeq) return;
                    if (err || !cards || !cards.length) return oncomplite([]);
                    oncomplite([{ title: title, results: cards, total: cards.length, total_pages: 1 }]);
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
        var title = tr('dm_title', MENU_TITLE);
        var sort = Lampa.Storage.get('menu_sort', []);
        var migrated = Lampa.Storage.get('dm_menu_bottom_v1', false);
        var idx = sort.indexOf(title);
        if (!migrated && idx >= 0) {
            sort.splice(idx, 1);
            idx = -1;
            Lampa.Storage.set('dm_menu_bottom_v1', true);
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
            component: 'dailymotion',
            name: tr('dm_title', MENU_TITLE),
            icon: ICON_MENU
        });
        Lampa.SettingsApi.addParam({
            component: 'dailymotion',
            param: { name: 'dailymotion_proxy', type: 'input', values: '', default: DEFAULT_PROXY },
            field: {
                name: tr('dm_proxy_name', 'CORS-прокси (для Web)'),
                description: tr('dm_proxy_descr', 'Используется только в браузере; на Android TV напрямую')
            }
        });
    }

    function init() {
        initLang();
        installHistoryIsolation();
        var style = document.createElement('style');
        style.textContent = STYLE;
        document.head.appendChild(style);

        Lampa.Component.add('dailymotion_main', CatalogPage);
        Lampa.Component.add('dailymotion_section', SectionPage);
        Lampa.Component.add('dailymotion_search', SearchPage);
        Lampa.Component.add('dailymotion_watch', WatchPage);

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

    window.__dailymotion_adapter = {
        version: PLUGIN_VERSION,
        svc: SVC_NAME,
        shouldPrioritizeRuAudio: shouldPrioritizeRuAudio,
        scoreRuAudio: scoreRuAudio,
        sortByLangPriority: sortByLangPriority,
        dmApiUrl: dmApiUrl,
        dmToCard: dmToCard,
        dmSearch: dmSearch,
        dmResolveStream: dmResolveStream,
        dmBuildEmbedUrl: dmBuildEmbedUrl,
        getRecentList: getRecentList,
        saveRecentCard: saveRecentCard,
        isAllowedHost: isAllowedHost,
        safeHttpUrl: safeHttpUrl,
        sanitizeText: sanitizeText,
        esc: esc
    };

    try { installSearchProtection(); } catch (e) {}
    start();
})();
