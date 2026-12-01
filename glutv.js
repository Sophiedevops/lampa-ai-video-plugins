(function () {
    'use strict';

    if (window.glutv_lampa_plugin) return;
    window.glutv_lampa_plugin = true;

    var PLUGIN_VERSION = '1.0.0';
    var SVC_NAME = 'glutv';
    var MENU_TITLE = 'Glu.tv AI';
    var HISTORY_SOURCE = 'glutv';
    var DEFAULT_PROXY = '';
    var DEFAULT_AUDIO_API = '';
    var DEFAULT_HLS_API = '';
    var TIMEOUT = 15000;
    var THROTTLE_MS = 350;
    var SCROLL_PAUSE_MS = 500;
    var play_lock_until = 0;

    var ALLOWED_HOSTS = [
        'glu.tv',
        'i.ytimg.com',
        'youtube.com',
        'youtube-nocookie.com'
    ];
    var YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

    var GLU_GENRES = [
        { slug: 'full-movies',    titleKey: 'glu_g_full',     fallback: 'Полные ИИ-фильмы' },
        { slug: 'festival-films', titleKey: 'glu_g_fest',     fallback: 'Фестивальное ИИ-кино' },
        { slug: 'drama',          titleKey: 'glu_g_drama',    fallback: 'Драма' },
        { slug: 'sci-fi',         titleKey: 'glu_g_scifi',    fallback: 'Фантастика' },
        { slug: 'action',         titleKey: 'glu_g_action',   fallback: 'Экшен' },
        { slug: 'animation',      titleKey: 'glu_g_anim',     fallback: 'Анимация (визуал)' },
        { slug: 'asmr',           titleKey: 'glu_g_asmr',     fallback: 'ASMR (без слов)' },
        { slug: 'fantasy',        titleKey: 'glu_g_fantasy',  fallback: 'Фэнтези' },
        { slug: 'horror',         titleKey: 'glu_g_horror',   fallback: 'Ужасы' },
        { slug: 'comedy',         titleKey: 'glu_g_comedy',   fallback: 'Комедия' },
        { slug: 'documentary',    titleKey: 'glu_g_doc',      fallback: 'Документальное' },
        { slug: 'music-videos',   titleKey: 'glu_g_music',    fallback: 'Музыкальные клипы' },
        { slug: 'historical',     titleKey: 'glu_g_hist',     fallback: 'Исторические' },
        { slug: 'disaster',       titleKey: 'glu_g_disaster', fallback: 'Катастрофы' },
        { slug: 'shorts',         titleKey: 'glu_g_shorts',   fallback: 'Короткометражки' }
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

    var ICON_MENU = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M10 8.5l6 3.5-6 3.5v-7z" fill="currentColor"/></svg>';
    var ICON_SEARCH = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';

    var STYLE = [
        '.items-line .card--glutv { width: 21em; }',
        '.card--glutv .card__view { padding-bottom: 56.25%; margin-bottom: 0.7em; }',
        '.card--glutv .card__img { object-fit: cover; }',
        '.card--glutv .card__title { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.3; max-height: 2.6em; }',
        '.card__glu-badge { position: absolute; left: 0.6em; bottom: 0.6em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(0, 0, 0, 0.78); font-size: 0.78em; font-weight: 700; line-height: 1.2; color: #fff; }',
        '.card__glu-badge--match { background: rgba(24, 144, 255, 0.92); }',
        '.card__glu-badge--visual { background: rgba(82, 196, 26, 0.9); }',
        '.card--glu-search .card__view { background: rgba(255, 255, 255, 0.08); }',
        '.card--glu-search svg { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 3em; height: 3em; opacity: 0.8; }',
        '.glu-watch { padding: 0 1.5em 3em; }',
        '.glu-watch__inner { margin: 0 auto; max-width: 72em; }',
        '.glu-watch__bar { display: flex; gap: 0.8em; margin-bottom: 0.8em; flex-wrap: wrap; }',
        '.glu-watch__btn { padding: 0.5em 1em; border-radius: 0.5em; background: rgba(255,255,255,0.12); color: #fff; font-weight: 600; cursor: pointer; }',
        '.glu-watch__btn.focus, .glu-watch__btn:hover { background: #fff; color: #000; }',
        '.glu-watch__player { position: relative; padding-top: 56.25%; background: #000; border-radius: 1em; overflow: hidden; }',
        '.glu-watch__player iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }',
        '.glu-watch__title { margin-top: 0.8em; font-size: 1.5em; font-weight: 600; }',
        '@media screen and (max-width: 480px) { .items-line .card--glutv { width: 18em; } }'
    ].join('\n');

    // Полная 4-язычная локализация (ru, uk, be, en)
    var LANG = {
        glu_title: { ru: 'Glu.tv AI', uk: 'Glu.tv AI', be: 'Glu.tv AI', en: 'Glu.tv AI' },
        glu_search: { ru: 'Поиск', uk: 'Пошук', be: 'Пошук', en: 'Search' },
        glu_search_hint: { ru: 'Поиск ИИ-фильмов на Glu.tv', uk: 'Пошук ШІ-фільмів на Glu.tv', be: 'Пошук ШІ-фільмаў на Glu.tv', en: 'Search AI films on Glu.tv' },
        glu_search_empty: { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', be: 'Нічога не знойдзена', en: 'Nothing found' },
        glu_back: { ru: 'Назад', uk: 'Назад', be: 'Назад', en: 'Back' },
        glu_ext_player: { ru: 'Открыть в плеере Lampa (внешний)', uk: 'Відкрити в плеєрі Lampa (зовнішній)', be: 'Адкрыць у плэеры Lampa (знешні)', en: 'Open in Lampa / External Player' },
        glu_mode_name: { ru: 'Плеер для Glu.tv AI', uk: 'Плеєр для Glu.tv AI', be: 'Плэер для Glu.tv AI', en: 'Player for Glu.tv AI' },
        glu_mode_descr: { ru: 'Прямой поток (HLS + аудиодорожки) в плеер из Настройки → Плеер (Vimu/VLC/Встроенный) или страница просмотра', uk: 'Прямий потік у плеєр з Налаштування → Плеєр або сторінка перегляду', be: 'Прамы паток у плэер з Налады → Плэер або старонка прагляду', en: 'Direct HLS stream to Lampa/External player or Watch page' },
        glu_mode_direct: { ru: 'Плеер Lampa (внешний / встроенный)', uk: 'Плеєр Lampa (зовнішній / вбудований)', be: 'Плэер Lampa (знешні / убудаваны)', en: 'Lampa Player (External / Inner)' },
        glu_mode_watch: { ru: 'Страница просмотра (iframe)', uk: 'Сторінка перегляду (iframe)', be: 'Старонка прагляду (iframe)', en: 'Watch Page (iframe)' },
        glu_lang_switch: { ru: 'Язык плеера: ', uk: 'Мова плеєра: ', be: 'Мова плэера: ', en: 'Player language: ' },
        glu_g_full: { ru: 'Полные ИИ-фильмы', uk: 'Повні ШІ-фільми', be: 'Поўныя ШІ-фільмы', en: 'Full AI Movies' },
        glu_g_fest: { ru: 'Фестивальное ИИ-кино', uk: 'Фестивальне ШІ-кіно', be: 'Фестывальнае ШІ-кіно', en: 'Festival Films' },
        glu_g_drama: { ru: 'Драма', uk: 'Драма', be: 'Драма', en: 'Drama' },
        glu_g_scifi: { ru: 'Фантастика', uk: 'Фантастика', be: 'Фантастыка', en: 'Sci-Fi' },
        glu_g_action: { ru: 'Экшен', uk: 'Екшн', be: 'Экшн', en: 'Action' },
        glu_g_anim: { ru: 'Анимация (визуал)', uk: 'Анімація (візуал)', be: 'Анімацыя (візуал)', en: 'Animation' },
        glu_g_asmr: { ru: 'ASMR (без слов)', uk: 'ASMR (без слів)', be: 'ASMR (без слоў)', en: 'ASMR (No Dialogue)' },
        glu_g_fantasy: { ru: 'Фэнтези', uk: 'Фентезі', be: 'Фэнтэзі', en: 'Fantasy' },
        glu_g_horror: { ru: 'Ужасы', uk: 'Жахи', be: 'Жахі', en: 'Horror' },
        glu_g_comedy: { ru: 'Комедия', uk: 'Комедія', be: 'Камедыя', en: 'Comedy' },
        glu_g_doc: { ru: 'Документальное', uk: 'Документальне', be: 'Дакументальнае', en: 'Documentary' },
        glu_g_music: { ru: 'Музыкальные клипы', uk: 'Музичні кліпи', be: 'Музычныя кліпы', en: 'Music Videos' },
        glu_g_hist: { ru: 'Исторические', uk: 'Історичні', be: 'Гістарычныя', en: 'Historical' },
        glu_g_disaster: { ru: 'Катастрофы', uk: 'Катастрофи', be: 'Катастрофы', en: 'Disaster' },
        glu_g_shorts: { ru: 'Короткометражки', uk: 'Короткометражки', be: 'Кароткаметражкі', en: 'Shorts' },
        glu_proxy_name: { ru: 'CORS-прокси (для Web)', uk: 'CORS-проксі (для Web)', be: 'CORS-проксі (для Web)', en: 'CORS Proxy (Desktop Web)' },
        glu_proxy_descr: { ru: 'Используется в браузере; на Android TV запросы идут напрямую', uk: 'Використовується в браузері; на Android TV напряму', be: 'Выкарыстоўваецца ў браўзеры; на Android TV напрамую', en: 'Used on Desktop Web; Android TV connects directly' }
    };

    var api_queue = [];
    var api_busy = false;
    var api_last_ts = 0;
    var genre_cache = {};
    var audio_map = {};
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

    // Динамический выбор из 4 языков самой Lampa (ru / uk / be / en)
    function getLampaLang() {
        var raw = '';
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                raw = Lampa.Storage.get('language', '') || '';
            }
        } catch (e) {}
        var code = String(raw || 'ru').toLowerCase().substring(0, 2);
        if (code === 'ru' || code === 'uk' || code === 'be' || code === 'en') return code;
        return 'en';
    }

    // Приоритетные коды аудиодорожек по основному языку Lampa; для en — [] (без принудительной сортировки)
    function getTargetAudioLangs() {
        var code = getLampaLang();
        if (code === 'en') return [];
        if (code === 'uk') return ['uk', 'ru'];
        if (code === 'be') return ['be', 'ru'];
        return ['ru'];
    }

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function stripTags(s) {
        return String(s == null ? '' : s)
            .replace(/<[^>]*>/g, ' ')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&amp;/gi, '&')
            .replace(/&#39;|&#x27;|&apos;/gi, "'")
            .replace(/&quot;/gi, '"')
            .replace(/&#(\d+);/g, function (m, c) { var n = parseInt(c, 10); return n > 0 && n < 65536 ? String.fromCharCode(n) : ''; })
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

    function isTvOrAndroid() {
        try {
            if (window.Lampa && Lampa.Platform) {
                if (Lampa.Platform.is && (Lampa.Platform.is('android') || Lampa.Platform.tv())) return true;
            }
        } catch (e) {}
        return /Android|TV|SmartTV|Web0S|Tizen/i.test(navigator.userAgent || '');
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
                p = Lampa.Storage.get('glutv_proxy', '') || '';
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

    function gluFetchHtml(url, callback) {
        if (!isAllowedHost(url)) return callback(new Error('disallowed host'), null);

        enqueueApi(function (release) {
            function done(err, text) {
                release();
                callback(err, text);
            }

            if (isTvOrAndroid() && window.Lampa && Lampa.Reguest) {
                try {
                    var net = new Lampa.Reguest();
                    net.timeout(TIMEOUT);
                    net.native(url, function (raw) {
                        done(null, String(raw || ''));
                    }, function () {
                        done(new Error('glu native fail'), null);
                    }, false, { dataType: 'text' });
                    return;
                } catch (e) {}
            }

            xhrGet(buildProxyUrl(url), function (err, html) {
                if (!err && html) return done(null, html);
                xhrGet(url, done);
            });
        });
    }

    function fetchAudioTracksBatch(ytIds, callback) {
        var missing = [];
        var i;
        for (i = 0; i < ytIds.length; i++) {
            if (YT_ID_RE.test(ytIds[i]) && !audio_map[ytIds[i]]) missing.push(ytIds[i]);
        }
        if (!missing.length) return callback();
        var batch = missing.slice(0, 8);
        xhrGet(DEFAULT_AUDIO_API + encodeURIComponent(batch.join(',')), function (err, txt) {
            if (!err && txt) {
                try {
                    var j = JSON.parse(txt);
                    if (j && typeof j === 'object') {
                        for (var k in j) {
                            if (Object.prototype.hasOwnProperty.call(j, k)) audio_map[k] = j[k];
                        }
                    }
                } catch (e) {}
            }
            callback();
        });
    }

    function getCardModules() {
        if (!card_modules && window.Lampa && Lampa.Card && Lampa.Card.module) {
            card_modules = Lampa.Card.module('Card');
        }
        return card_modules;
    }

    function gluParseGenreHtml(html, genreSlug) {
        var out = [];
        var seen = {};
        if (!html) return out;
        var re = /<a\b[^>]*href=["'][^"']*\/f\/([A-Za-z0-9_-]{11})-([^"'\/]+)\/?[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;
        var m;
        while ((m = re.exec(html)) !== null) {
            var ytId = m[1];
            var slug = m[2];
            if (seen[ytId]) continue;
            seen[ytId] = true;
            var title = stripTags(m[3]) || slug.replace(/-/g, ' ');
            var poster = safeHttpUrl('https://i.ytimg.com/vi/' + ytId + '/hqdefault.jpg');
            out.push({
                id: ytId,
                ytId: ytId,
                slug: slug,
                genre: genreSlug || '',
                source: HISTORY_SOURCE,
                title: title,
                name: title,
                img: poster,
                poster: poster,
                background: poster,
                params: { module: getCardModules() }
            });
        }
        return out;
    }

    function cardAudioRank(card, targets) {
        var tracks = audio_map[card.ytId] || null;
        if (tracks && tracks.length) {
            for (var i = 0; i < targets.length; i++) {
                for (var j = 0; j < tracks.length; j++) {
                    if (tracks[j] === targets[i]) return 0;
                }
            }
        }
        var g = String(card.genre || '').toLowerCase();
        if (g === 'asmr' || g === 'animation' || g === 'music-videos') return 1;
        return 2;
    }

    function applyAudioBadges(cards) {
        var targets = getTargetAudioLangs();
        for (var i = 0; i < cards.length; i++) {
            var c = cards[i];
            var tracks = audio_map[c.ytId] || null;
            var g = String(c.genre || '').toLowerCase();
            var matched = '';
            if (tracks && tracks.length && targets.length) {
                for (var t = 0; t < targets.length; t++) {
                    if (tracks.indexOf(targets[t]) !== -1) { matched = targets[t].toUpperCase(); break; }
                }
            }
            if (matched) {
                c.gluBadge = matched + ' / EN';
                c.gluBadgeType = 'match';
            } else if (g === 'asmr' || g === 'animation' || g === 'music-videos') {
                c.gluBadge = 'VISUAL';
                c.gluBadgeType = 'visual';
            } else {
                c.gluBadge = 'EN';
                c.gluBadgeType = 'en';
            }
        }
    }

    function gluSortCards(cards) {
        if (!cards || !cards.length) return cards || [];
        applyAudioBadges(cards);
        var targets = getTargetAudioLangs();
        if (!targets.length) return cards.slice();
        var dec = new Array(cards.length);
        for (var i = 0; i < cards.length; i++) {
            dec[i] = { c: cards[i], r: cardAudioRank(cards[i], targets), o: i };
        }
        dec.sort(function (a, b) { return a.r - b.r || a.o - b.o; });
        var out = new Array(cards.length);
        for (var k = 0; k < dec.length; k++) out[k] = dec[k].c;
        return out;
    }

    function gluLoadGenre(slug, callback) {
        if (genre_cache[slug] && genre_cache[slug].length) {
            return callback(null, gluSortCards(genre_cache[slug].slice()));
        }
        var url = 'https://glu.tv/' + encodeURIComponent(slug) + '/';
        gluFetchHtml(url, function (err, html) {
            if (err || !html) return callback(err || new Error('empty html'), []);
            var cards = gluParseGenreHtml(html, slug);
            genre_cache[slug] = cards;

            var targets = getTargetAudioLangs();
            if (targets.length && cards.length) {
                var probeIds = [];
                for (var i = 0; i < Math.min(cards.length, 8); i++) probeIds.push(cards[i].ytId);
                fetchAudioTracksBatch(probeIds, function () {
                    callback(null, gluSortCards(cards.slice()));
                });
            } else {
                callback(null, gluSortCards(cards.slice()));
            }
        });
    }

    function gluBuildEmbedUrl(ytId, langOverride) {
        if (!YT_ID_RE.test(ytId || '')) return '';
        var hl = langOverride || getLampaLang();
        var orig = '';
        try {
            if (window.location && window.location.origin && window.location.origin !== 'null') {
                orig = '&origin=' + encodeURIComponent(window.location.origin);
            }
        } catch (e) {}
        // cc_load_policy=0 отключает субтитры по умолчанию; enablejsapi=1 + origin + referrerpolicy устраняют YouTube Error 153
        return 'https://www.youtube.com/embed/' + encodeURIComponent(ytId) +
            '?autoplay=1&rel=0&cc_load_policy=0&enablejsapi=1&hl=' + encodeURIComponent(hl) + orig;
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

    function getHlsApiBase() {
        var base = DEFAULT_HLS_API;
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                base = Lampa.Storage.get('glutv_hls_api', '') || DEFAULT_HLS_API;
            }
        } catch (e) {}
        return String(base || '').replace(/^\s+|\s+$/g, '');
    }

    function buildDirectHlsUrl(ytId, langOverride, maxH) {
        var base = getHlsApiBase();
        if (!base) return '';
        var lang = langOverride || getLampaLang();
        var u = base + '?id=' + encodeURIComponent(ytId) + '&lang=' + encodeURIComponent(lang);
        if (!isTvOrAndroid()) u += '&proxy=1';
        if (maxH > 0) u += '&maxh=' + maxH;
        return u;
    }

    function openWatchPage(video) {
        if (!video || !video.ytId || !window.Lampa || !Lampa.Activity || !Lampa.Activity.push) return;
        Lampa.Activity.push({
            component: 'glutv_watch',
            title: video.title || MENU_TITLE,
            video: video,
            ytId: video.ytId,
            url: '',
            page: 1
        });
    }

    // Как в vkvideo.js: playDirect -> Lampa.Player.play (автоматически использует внешний плеер из Настройки -> Плеер)
    function playDirect(video, langOverride) {
        if (!video || !video.ytId || !YT_ID_RE.test(video.ytId)) return;
        if (!getHlsApiBase()) {
            var activeComp = '';
            try {
                if (window.Lampa && Lampa.Activity && Lampa.Activity.active) {
                    activeComp = (Lampa.Activity.active() || {}).component || '';
                }
            } catch (e) {}
            if (activeComp !== 'glutv_watch') {
                openWatchPage(video);
            } else if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                Lampa.Noty.show('HLS API (glutv_hls_api) не настроен');
            }
            return;
        }
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 4000;

        var urlAuto = buildDirectHlsUrl(video.ytId, langOverride, 0);
        var q1080 = buildDirectHlsUrl(video.ytId, langOverride, 1080);
        var q720 = buildDirectHlsUrl(video.ytId, langOverride, 720);
        var q480 = buildDirectHlsUrl(video.ytId, langOverride, 480);

        if (window.Lampa && Lampa.Player && Lampa.Player.play) {
            var playData = {
                url: q1080,
                title: video.title || MENU_TITLE,
                quality: {
                    '1080p': q1080,
                    '720p': q720,
                    '480p': q480,
                    'Auto': urlAuto
                },
                subtitles: []
            };
            Lampa.Player.play(playData);
            disableDefaultSubtitles();
            return;
        }
        play_lock_until = 0;
    }

    function openVideo(video) {
        if (!video || !video.ytId) return;
        var mode = 'direct';
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                mode = Lampa.Storage.get('glutv_player_mode', 'direct') || 'direct';
            }
        } catch (e) {}
        if ((isTvOrAndroid() || mode === 'direct') && getHlsApiBase()) {
            playDirect(video);
        } else {
            openWatchPage(video);
        }
    }

    function openMore(more, title) {
        if (!more || !more.slug) return;
        Lampa.Activity.push({
            component: 'glutv_section',
            title: title || MENU_TITLE,
            glu_slug: more.slug,
            url: '',
            page: 1
        });
    }

    function startSearch() {
        if (!window.Lampa || !Lampa.Input) return;
        Lampa.Input.edit({
            title: tr('glu_search', 'Поиск') + ' ' + MENU_TITLE,
            value: '',
            free: true,
            nosave: true
        }, function (value) {
            value = String(value || '').replace(/^\s+|\s+$/g, '');
            if (!value) return;
            Lampa.Activity.push({
                component: 'glutv_search',
                title: tr('glu_search', 'Поиск') + ': ' + value,
                query: value,
                url: '',
                page: 1
            });
        });
    }

    function openCatalog() {
        Lampa.Activity.push({
            component: 'glutv_main',
            title: tr('glu_title', MENU_TITLE),
            url: '',
            page: 1
        });
    }

    function gluSearchLocal(query, callback) {
        var q = String(query || '').toLowerCase().replace(/^\s+|\s+$/g, '');
        if (!q) return callback(null, []);
        var pool = [];
        var seen = {};
        function collectFromCache() {
            for (var slug in genre_cache) {
                if (!Object.prototype.hasOwnProperty.call(genre_cache, slug)) continue;
                var arr = genre_cache[slug] || [];
                for (var i = 0; i < arr.length; i++) {
                    var c = arr[i];
                    if (seen[c.ytId]) continue;
                    if (c.title.toLowerCase().indexOf(q) !== -1 || c.ytId.toLowerCase() === q) {
                        seen[c.ytId] = true;
                        pool.push(c);
                    }
                }
            }
            callback(null, gluSortCards(pool));
        }
        if (genre_cache['drama'] || genre_cache['full-movies']) {
            collectFromCache();
        } else {
            gluLoadGenre('full-movies', function () {
                gluLoadGenre('drama', function () {
                    collectFromCache();
                });
            });
        }
    }

    var CardView = {
        onCreate: function () {
            this.html.classList.add('card--glutv');
            var data = this.data;
            var view = this.html.querySelector('.card__view');
            if (view && data && data.gluBadge) {
                var b = document.createElement('div');
                b.className = 'card__glu-badge' +
                    (data.gluBadgeType === 'match' ? ' card__glu-badge--match' : '') +
                    (data.gluBadgeType === 'visual' ? ' card__glu-badge--visual' : '');
                b.textContent = data.gluBadge;
                view.appendChild(b);
            }
        }
    };

    function setupCard(card, video) {
        if (video.is_search) {
            card.use({
                onCreate: function () {
                    this.html.classList.add('card--glutv', 'card--glu-search');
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

    function setupLine(line) {
        line.use({
            onMore: function (data) {
                if (data && data.more) openMore(data.more, data.title);
            },
            onInstance: setupCard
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
                    gluLoadGenre(def.slug, function (err, cards) {
                        if (!err && cards && cards.length) {
                            lines[idx] = {
                                title: tr(def.titleKey, def.fallback),
                                results: cards.slice(0, 20),
                                total_pages: 2,
                                more: { slug: def.slug }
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
                var searchCard = { is_search: true, title: tr('glu_search', 'Поиск'), params: { module: getCardModules() } };
                queue = GLU_GENRES.slice();
                var initial = queue.splice(0, 3);
                loadBatch(initial, function (lines) {
                    var out = [{ title: tr('glu_search', 'Поиск'), results: [searchCard] }].concat(lines);
                    if (out.length > 1) self.build(out);
                    else self.empty();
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

    // Движок скролла 1-в-1 из vkvideo.js + антифрод мини-пауза 500-650 мс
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
        var slug = (object && object.glu_slug) || 'drama';
        var allCards = null;
        var state = { currentPage: 1, hasMore: true, loading: false };

        function loadChunk(done, fail) {
            if (state.loading || !state.hasMore) return fail();
            state.loading = true;
            var pageToLoad = state.currentPage;
            var pause = pageToLoad > 1 ? (SCROLL_PAUSE_MS + Math.floor(Math.random() * 150)) : 0;

            function slicePage() {
                var start = (pageToLoad - 1) * 20;
                var chunk = allCards.slice(start, start + 20);
                state.loading = false;
                if (!chunk.length) {
                    state.hasMore = false;
                    return fail();
                }
                state.currentPage = pageToLoad + 1;
                state.hasMore = (start + 20) < allCards.length;
                done({ results: chunk, total_pages: state.hasMore ? 1000 : pageToLoad });
            }

            setTimeout(function () {
                if (allCards) return slicePage();
                gluLoadGenre(slug, function (err, cards) {
                    if (err || !cards || !cards.length) {
                        state.loading = false;
                        state.hasMore = false;
                        return fail();
                    }
                    allCards = cards;
                    slicePage();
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
                gluSearchLocal(object.query, function (err, cards) {
                    if (!err && cards && cards.length) self.build({ results: cards, total_pages: 1 });
                    else self.empty();
                });
            },
            onInstance: setupCard
        });
        return comp;
    }

    function WatchPage(object) {
        this.html = document.createElement('div');
        this.html.className = 'glu-watch';
        this.iframe = null;
        this.object = object;
        this.curLang = getLampaLang();
    }

    WatchPage.prototype.create = function () {
        var self = this;
        var inner = document.createElement('div');
        inner.className = 'glu-watch__inner';

        var bar = document.createElement('div');
        bar.className = 'glu-watch__bar';

        var backBtn = document.createElement('div');
        backBtn.className = 'glu-watch__btn selector';
        backBtn.textContent = tr('glu_back', 'Назад');
        backBtn.addEventListener('click', function () { Lampa.Activity.backward(); });
        bar.appendChild(backBtn);

        var extBtn = document.createElement('div');
        extBtn.className = 'glu-watch__btn selector';
        extBtn.textContent = tr('glu_ext_player', 'Открыть в плеере Lampa (внешний)');
        extBtn.addEventListener('click', function () {
            playDirect({ ytId: self.object.ytId, title: (self.object.video && self.object.video.title) || self.object.title || MENU_TITLE }, self.curLang);
        });
        bar.appendChild(extBtn);

        var langBtn = document.createElement('div');
        langBtn.className = 'glu-watch__btn selector';
        function updateLangLabel() {
            langBtn.textContent = tr('glu_lang_switch', 'Язык плеера: ') + self.curLang.toUpperCase();
        }
        updateLangLabel();
        langBtn.addEventListener('click', function () {
            var order = ['ru', 'uk', 'be', 'en'];
            var idx = order.indexOf(self.curLang);
            self.curLang = order[(idx + 1) % order.length];
            updateLangLabel();
            if (self.iframe) self.iframe.src = gluBuildEmbedUrl(self.object.ytId, self.curLang);
        });
        bar.appendChild(langBtn);
        inner.appendChild(bar);

        var playerBox = document.createElement('div');
        playerBox.className = 'glu-watch__player';
        var iframe = document.createElement('iframe');
        iframe.setAttribute('allowfullscreen', 'true');
        iframe.setAttribute('allow', 'autoplay; fullscreen; encrypted-media; picture-in-picture');
        // Перебиваем <meta name="referrer" content="never"> в Lampac ДО установки src (фикс YouTube Error 153)
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        try { iframe.referrerPolicy = 'strict-origin-when-cross-origin'; } catch (e) {}
        iframe.src = gluBuildEmbedUrl(this.object.ytId, this.curLang);
        this.iframe = iframe;
        playerBox.appendChild(iframe);
        inner.appendChild(playerBox);

        var titleEl = document.createElement('div');
        titleEl.className = 'glu-watch__title';
        titleEl.textContent = (this.object.video && this.object.video.title) || this.object.title || '';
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
        if (typeof Lampa.Search.addSource === 'function' && !Lampa.Search.addSource.__glu) {
            var orig = Lampa.Search.addSource;
            var wrapped = function (source) {
                normalize(source);
                return orig.apply(this, arguments);
            };
            wrapped.__glu = true;
            Lampa.Search.addSource = wrapped;
        }
    }

    function addSearchSource() {
        installSearchProtection();
        if (!window.Lampa || !Lampa.Search || !Lampa.Search.addSource) return;
        var title = tr('glu_title', MENU_TITLE);
        var reqSeq = 0;

        Lampa.Search.addSource({
            title: title,
            params: {
                save: true,
                lazy: true,
                start_typing: tr('glu_search_hint', 'Поиск ИИ-фильмов на Glu.tv'),
                nofound: tr('glu_search_empty', 'Ничего не найдено')
            },
            search: function (params, oncomplite) {
                var q = (params && params.query ? String(params.query) : '').replace(/^\s+|\s+$/g, '');
                var id = ++reqSeq;
                if (!q) return oncomplite([]);
                gluSearchLocal(q, function (err, cards) {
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

    // Размещение строго в конце основного списка (выше «Настройки» / «Консоль»)
    function addMenu() {
        var title = tr('glu_title', MENU_TITLE);
        var sort = Lampa.Storage.get('menu_sort', []);
        var idx = sort.indexOf(title);
        if (idx < 0) {
            sort.push(title);
            Lampa.Storage.set('menu_sort', sort);
        }
        Lampa.Menu.addButton(ICON_MENU, title, openCatalog);
    }

    function addSettings() {
        if (!window.Lampa || !Lampa.SettingsApi) return;
        Lampa.SettingsApi.addComponent({
            component: 'glutv',
            name: tr('glu_title', MENU_TITLE),
            icon: ICON_MENU
        });
        Lampa.SettingsApi.addParam({
            component: 'glutv',
            param: {
                name: 'glutv_player_mode',
                type: 'select',
                values: {
                    direct: tr('glu_mode_direct', 'Плеер Lampa (внешний / встроенный)'),
                    watch: tr('glu_mode_watch', 'Страница просмотра (iframe)')
                },
                default: 'direct'
            },
            field: {
                name: tr('glu_mode_name', 'Плеер для Glu.tv AI'),
                description: tr('glu_mode_descr', 'Прямой поток (HLS + аудиодорожки) в плеер из Настройки → Плеер')
            }
        });
        Lampa.SettingsApi.addParam({
            component: 'glutv',
            param: { name: 'glutv_proxy', type: 'input', values: '', default: DEFAULT_PROXY },
            field: {
                name: tr('glu_proxy_name', 'CORS-прокси (для Web)'),
                description: tr('glu_proxy_descr', 'Используется в браузере; на Android TV запросы идут напрямую')
            }
        });
    }

    function init() {
        initLang();
        var style = document.createElement('style');
        style.textContent = STYLE;
        document.head.appendChild(style);

        Lampa.Component.add('glutv_main', CatalogPage);
        Lampa.Component.add('glutv_section', SectionPage);
        Lampa.Component.add('glutv_search', SearchPage);
        Lampa.Component.add('glutv_watch', WatchPage);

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

    window.__glutv_adapter = {
        version: PLUGIN_VERSION,
        svc: SVC_NAME,
        getLampaLang: getLampaLang,
        getTargetAudioLangs: getTargetAudioLangs,
        gluParseGenreHtml: gluParseGenreHtml,
        gluLoadGenre: gluLoadGenre,
        gluSortCards: gluSortCards,
        gluBuildEmbedUrl: gluBuildEmbedUrl,
        isAllowedHost: isAllowedHost,
        safeHttpUrl: safeHttpUrl,
        esc: esc
    };

    try { installSearchProtection(); } catch (e) {}
    start();
})();
