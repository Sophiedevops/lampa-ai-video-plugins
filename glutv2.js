(function () {
    'use strict';

    if (window.glutv2_lampa_plugin) return;
    window.glutv2_lampa_plugin = true;

    var PLUGIN_VERSION = '2.1.0';
    var SVC_NAME = 'glutv2';
    var MENU_TITLE = 'Glu.tv v2';
    var HISTORY_SOURCE = 'glutv2';
    var RECENT_KEY = 'glu2_recent_v1';
    var RECENT_LIMIT = 20;
    var DEFAULT_PROXY = '';
    var DEFAULT_AUDIO_API = '';
    var DEFAULT_HLS_API = '';
    var DEFAULT_GATEWAY_API = '';
    var TIMEOUT = 15000;
    var CASCADE_TIMEOUT = 4500;
    var THROTTLE_MS = 350;
    var SCROLL_PAUSE_MS = 500;
    var MAX_HTML_SIZE = 1048576;
    var play_lock_until = 0;
    var last_dash_blob_url = '';

    var ALLOWED_HOSTS = [
        'glu.tv',
        'i.ytimg.com',
        'youtube.com',
        'youtube-nocookie.com',
        'googlevideo.com'
    ];
    var YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

    var GLU_GENRES = [
        { slug: 'new',            titleKey: 'glu2_g_new',      fallback: 'Новинки ИИ-кино' },
        { slug: 'full-movies',    titleKey: 'glu2_g_full',     fallback: 'Полные ИИ-фильмы' },
        { slug: 'festival-films', titleKey: 'glu2_g_fest',     fallback: 'Фестивальное ИИ-кино' },
        { slug: 'drama',          titleKey: 'glu2_g_drama',    fallback: 'Драма' },
        { slug: 'sci-fi',         titleKey: 'glu2_g_scifi',    fallback: 'Фантастика' },
        { slug: 'action',         titleKey: 'glu2_g_action',   fallback: 'Экшен' },
        { slug: 'romance',        titleKey: 'glu2_g_romance',  fallback: 'Мелодрама' },
        { slug: 'animation',      titleKey: 'glu2_g_anim',     fallback: 'Анимация (визуал)' },
        { slug: 'fantasy',        titleKey: 'glu2_g_fantasy',  fallback: 'Фэнтези' },
        { slug: 'horror',         titleKey: 'glu2_g_horror',   fallback: 'Ужасы' },
        { slug: 'comedy',         titleKey: 'glu2_g_comedy',   fallback: 'Комедия' },
        { slug: 'documentary',    titleKey: 'glu2_g_doc',      fallback: 'Документальное' },
        { slug: 'pov',            titleKey: 'glu2_g_pov',      fallback: 'POV-видео' },
        { slug: 'music-videos',   titleKey: 'glu2_g_music',    fallback: 'Музыкальные клипы' },
        { slug: 'asmr',           titleKey: 'glu2_g_asmr',     fallback: 'ASMR (без слов)' },
        { slug: 'historical',     titleKey: 'glu2_g_hist',     fallback: 'Исторические' },
        { slug: 'disaster',       titleKey: 'glu2_g_disaster', fallback: 'Катастрофы' },
        { slug: 'sports',         titleKey: 'glu2_g_sports',   fallback: 'Спорт' },
        { slug: 'ads',            titleKey: 'glu2_g_ads',      fallback: 'ИИ-реклама' },
        { slug: 'shorts',         titleKey: 'glu2_g_shorts',   fallback: 'Короткометражки' },
        { slug: 'all',            titleKey: 'glu2_g_all',      fallback: 'Все фильмы Glu.tv' }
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
        '.items-line .card--glutv2 { width: 21em; }',
        '.card--glutv2 .card__view { padding-bottom: 56.25%; margin-bottom: 0.7em; }',
        '.card--glutv2 .card__img { object-fit: cover; }',
        '.card--glutv2 .card__title { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.3; max-height: 2.6em; }',
        '.card__glu2-badge { position: absolute; left: 0.6em; bottom: 0.6em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(0, 0, 0, 0.78); font-size: 0.78em; font-weight: 700; line-height: 1.2; color: #fff; }',
        '.card__glu2-badge--match { background: rgba(24, 144, 255, 0.92); }',
        '.card__glu2-badge--visual { background: rgba(82, 196, 26, 0.9); }',
        '.card--glu2-search .card__view { background: rgba(255, 255, 255, 0.08); }',
        '.card--glu2-search svg { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 3em; height: 3em; opacity: 0.8; }',
        '.glu2-watch { padding: 0 1.5em 3em; }',
        '.glu2-watch__inner { margin: 0 auto; max-width: 72em; }',
        '.glu2-watch__bar { display: flex; gap: 0.8em; margin-bottom: 0.8em; flex-wrap: wrap; }',
        '.glu2-watch__btn { padding: 0.5em 1em; border-radius: 0.5em; background: rgba(255,255,255,0.12); color: #fff; font-weight: 600; cursor: pointer; }',
        '.glu2-watch__btn.focus, .glu2-watch__btn:hover { background: #fff; color: #000; }',
        '.glu2-watch__player { position: relative; padding-top: 56.25%; background: #000; border-radius: 1em; overflow: hidden; }',
        'body.selectbox--open .glu2-watch__player { display: none !important; }',
        '.glu2-watch__player iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }',
        '.glu2-watch__title { margin-top: 0.8em; font-size: 1.5em; font-weight: 600; }',
        '.glu2-watch__hint { margin-top: 0.45em; font-size: 1.05em; opacity: 0.72; }',
        '@media screen and (max-width: 768px), (orientation: portrait) { .glu2-watch__player { padding-top: 0; height: 58vh; min-height: 26em; } }',
        '@media screen and (max-width: 480px) { .items-line .card--glutv2 { width: 18em; } }'
    ].join('\n');

    // Полная 4-язычная локализация (ru, uk, be, en)
    var LANG = {
        glu2_title: { ru: 'Glu.tv v2', uk: 'Glu.tv v2', be: 'Glu.tv v2', en: 'Glu.tv v2' },
        glu2_search: { ru: 'Поиск', uk: 'Пошук', be: 'Пошук', en: 'Search' },
        glu2_search_hint: { ru: 'Поиск ИИ-фильмов на Glu.tv', uk: 'Пошук ШІ-фільмів на Glu.tv', be: 'Пошук ШІ-фільмаў на Glu.tv', en: 'Search AI films on Glu.tv' },
        glu2_search_empty: { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', be: 'Нічога не знойдзена', en: 'Nothing found' },
        glu2_back: { ru: 'Назад', uk: 'Назад', be: 'Назад', en: 'Back' },
        glu2_ytdlp_name: { ru: 'URL локального YT-DLP шлюза (опционально)', uk: 'URL локального YT-DLP шлюзу (опціонально)', be: 'URL лакальнага YT-DLP шлюза (апцыянальна)', en: 'Local YT-DLP Gateway URL (optional)' },
        glu2_ytdlp_descr: { ru: 'Для внешних плееров (Vimu/VLC); например http://192.168.1.128:8765', uk: 'Для зовнішніх плеєрів (Vimu/VLC); наприклад http://192.168.1.128:8765', be: 'Для знешніх плэераў (Vimu/VLC); напрыклад http://192.168.1.128:8765', en: 'For external players (Vimu/VLC); e.g. http://192.168.1.128:8765' },
        glu2_recent: { ru: 'Недавно просмотренное', uk: 'Нещодавно переглянуте', be: 'Нядаўна прагледзенае', en: 'Recently Watched' },
        glu2_audio_btn: { ru: 'Озвучка: ', uk: 'Озвучка: ', be: 'Агучка: ', en: 'Audio Track: ' },
        glu2_audio_in_gear: { ru: 'Озвучки: ', uk: 'Озвучки: ', be: 'Агучкі: ', en: 'Audio tracks: ' },
        glu2_audio_gear_suffix: { ru: ' (в ⚙ плеера)', uk: ' (у ⚙ плеєра)', be: ' (у ⚙ плэера)', en: ' (in ⚙ player)' },
        glu2_audio_hint: { ru: 'Для смены озвучки нажмите ⚙ → Звуковая дорожка внутри плеера', uk: 'Для зміни озвучки натисніть ⚙ → Звукова доріжка всередині плеєра', be: 'Для змены агучкі націсніце ⚙ → Гукавая дарожка ўнутры плэера', en: 'To switch dubbing, click ⚙ → Audio track inside the player' },
        glu2_audio_orig: { ru: 'Оригинал (1 дорожка)', uk: 'Оригінал (1 доріжка)', be: 'Арыгінал (1 дарожка)', en: 'Original (1 track)' },
        glu2_audio_pick: { ru: 'Доступные озвучки', uk: 'Доступні озвучки', be: 'Даступныя агучкі', en: 'Available Audio Tracks' },
        glu2_audio_inplayer: { ru: 'Переключите в ⚙ → Звуковая дорожка внутри плеера', uk: 'Перемкніть у ⚙ → Звукова доріжка всередині плеєра', be: 'Пераключыце ў ⚙ → Гукавая дарожка ўнутры плэера', en: 'Switch in ⚙ → Audio track inside player' },
        glu2_g_new: { ru: 'Новинки ИИ-кино', uk: 'Новинки ШІ-кіно', be: 'Навінкі ШІ-кіно', en: 'New AI Films' },
        glu2_g_full: { ru: 'Полные ИИ-фильмы', uk: 'Повні ШІ-фільми', be: 'Поўныя ШІ-фільмы', en: 'Full AI Movies' },
        glu2_g_fest: { ru: 'Фестивальное ИИ-кино', uk: 'Фестивальне ШІ-кіно', be: 'Фестывальнае ШІ-кіно', en: 'Festival Films' },
        glu2_g_drama: { ru: 'Драма', uk: 'Драма', be: 'Драма', en: 'Drama' },
        glu2_g_scifi: { ru: 'Фантастика', uk: 'Фантастика', be: 'Фантастыка', en: 'Sci-Fi' },
        glu2_g_action: { ru: 'Экшен', uk: 'Екшн', be: 'Экшн', en: 'Action' },
        glu2_g_romance: { ru: 'Мелодрама', uk: 'Мелодрама', be: 'Меладрама', en: 'Romance' },
        glu2_g_anim: { ru: 'Анимация (визуал)', uk: 'Анімація (візуал)', be: 'Анімацыя (візуал)', en: 'Animation' },
        glu2_g_asmr: { ru: 'ASMR (без слов)', uk: 'ASMR (без слів)', be: 'ASMR (без слоў)', en: 'ASMR (No Dialogue)' },
        glu2_g_fantasy: { ru: 'Фэнтези', uk: 'Фентезі', be: 'Фэнтэзі', en: 'Fantasy' },
        glu2_g_horror: { ru: 'Ужасы', uk: 'Жахи', be: 'Жахі', en: 'Horror' },
        glu2_g_comedy: { ru: 'Комедия', uk: 'Комедія', be: 'Камедыя', en: 'Comedy' },
        glu2_g_doc: { ru: 'Документальное', uk: 'Документальне', be: 'Дакументальнае', en: 'Documentary' },
        glu2_g_pov: { ru: 'POV-видео', uk: 'POV-відео', be: 'POV-відэа', en: 'POV' },
        glu2_g_music: { ru: 'Музыкальные клипы', uk: 'Музичні кліпи', be: 'Музычныя кліпы', en: 'Music Videos' },
        glu2_g_hist: { ru: 'Исторические', uk: 'Історичні', be: 'Гістарычныя', en: 'Historical' },
        glu2_g_disaster: { ru: 'Катастрофы', uk: 'Катастрофи', be: 'Катастрофы', en: 'Disaster' },
        glu2_g_sports: { ru: 'Спорт', uk: 'Спорт', be: 'Спорт', en: 'Sports' },
        glu2_g_ads: { ru: 'ИИ-реклама', uk: 'ШІ-реклама', be: 'ШІ-рэклама', en: 'AI Ads' },
        glu2_g_shorts: { ru: 'Короткометражки', uk: 'Короткометражки', be: 'Кароткаметражкі', en: 'Shorts' },
        glu2_g_all: { ru: 'Все фильмы Glu.tv', uk: 'Усі фільми Glu.tv', be: 'Усе фільмы Glu.tv', en: 'All Glu.tv Films' },
        glu2_proxy_name: { ru: 'CORS-прокси (для Web)', uk: 'CORS-проксі (для Web)', be: 'CORS-проксі (для Web)', en: 'CORS Proxy (Desktop Web)' },
        glu2_proxy_descr: { ru: 'Используется в браузере; на Android TV запросы идут напрямую', uk: 'Використовується в браузері; на Android TV напряму', be: 'Выкарыстоўваецца ў браўзеры; на Android TV напрамую', en: 'Used on Desktop Web; Android TV connects directly' },
        glu2_gw_name: { ru: 'Резервный шлюз (Piped / Invidious / Cobalt)', uk: 'Резервний шлюз (Piped / Invidious / Cobalt)', be: 'Рэзервовы шлюз (Piped / Invidious / Cobalt)', en: 'Gateway API (Piped / Invidious / Cobalt)' },
        glu2_gw_descr: { ru: 'Опционально: URL шлюза для Уровня B каскада', uk: 'Опціонально: URL шлюзу для Рівня B каскаду', be: 'Апцыянальна: URL шлюза для Узроўня B каскаду', en: 'Optional Level B fallback gateway URL' },
        glu2_hls_name: { ru: 'HLS-резолвер (yt-hls.m3u8)', uk: 'HLS-резолвер (yt-hls.m3u8)', be: 'HLS-рэзолвер (yt-hls.m3u8)', en: 'HLS Resolver (yt-hls.m3u8)' },
        glu2_hls_descr: { ru: 'Опционально: Уровень C для 1080p/4K + переключения озвучек в Vimu/VLC', uk: 'Опціонально: Рівень C для 1080p/4K + озвучок', be: 'Апцыянальна: Узровень C для 1080p/4K + агучак', en: 'Optional Level C resolver for 1080p HLS & multi-audio' }
    };

    var api_queue = [];
    var api_busy = false;
    var api_last_ts = 0;
    var genre_cache = {};
    var audio_map = {};
    var yt_tracks_cache = {};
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
            .replace(/&#(\d+);/g, function (m, c) {
                var n = parseInt(c, 10);
                return n >= 32 && n < 65536 && n !== 60 && n !== 62 ? String.fromCharCode(n) : '';
            })
            .replace(/<[^>]*>/g, ' ')
            .replace(/[<>]/g, '')
            .replace(/[\u0000-\u001F\u007F]/g, '')
            .replace(/\s+/g, ' ')
            .replace(/^\s+|\s+$/g, '');
    }

    function extractVideoId(input) {
        var s = String(input || '').replace(/^\s+|\s+$/g, '');
        if (!s) return '';
        if (YT_ID_RE.test(s)) return s;
        var m = /glu\.tv\/f\/([A-Za-z0-9_-]{11})(?:[-/?#]|$)/i.exec(s);
        if (m) return m[1];
        m = /(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i.exec(s);
        return m ? m[1] : '';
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
                p = Lampa.Storage.get('glutv2_proxy', '') || '';
            }
        } catch (e) {}
        return safeHttpUrl(p || DEFAULT_PROXY);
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

    function getAudioApiBase() {
        var base = DEFAULT_AUDIO_API;
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                base = Lampa.Storage.get('glutv2_audio_api', '') || DEFAULT_AUDIO_API;
            }
        } catch (e) {}
        return safeHttpUrl(base);
    }

    function fetchAudioTracksBatch(ytIds, callback) {
        var audioBase = getAudioApiBase();
        if (!audioBase) return callback();
        var missing = [];
        var i;
        for (i = 0; i < ytIds.length; i++) {
            if (YT_ID_RE.test(ytIds[i]) && !audio_map[ytIds[i]]) missing.push(ytIds[i]);
        }
        if (!missing.length) return callback();
        var batch = missing.slice(0, 8);
        xhrGet(audioBase + encodeURIComponent(batch.join(',')), function (err, txt) {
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

    // --- Единая изоляция истории Lampa + «Недавно просмотренное» ---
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
        if (!card || !card.ytId) return;
        var item = {
            id: String(card.ytId),
            ytId: String(card.ytId),
            slug: String(card.slug || ''),
            genre: String(card.genre || ''),
            source: HISTORY_SOURCE,
            title: stripTags(card.title || card.name || ''),
            name: stripTags(card.title || card.name || ''),
            img: safeHttpUrl(card.img || card.poster || ('https://i.ytimg.com/vi/' + card.ytId + '/hqdefault.jpg')),
            poster: safeHttpUrl(card.poster || card.img || ('https://i.ytimg.com/vi/' + card.ytId + '/hqdefault.jpg')),
            background: safeHttpUrl(card.background || card.poster || ('https://i.ytimg.com/vi/' + card.ytId + '/hqdefault.jpg')),
            glu2Badge: String(card.glu2Badge || ''),
            glu2BadgeType: String(card.glu2BadgeType || '')
        };
        var list = getRecentList();
        var out = [item];
        for (var i = 0; i < list.length; i++) {
            if (list[i] && String(list[i].ytId || list[i].id) !== item.ytId) out.push(list[i]);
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
        if (window.Lampa && Lampa.Favorite && typeof Lampa.Favorite.add === 'function' && !Lampa.Favorite.add.__glu2Wrapped) {
            var prevAdd = Lampa.Favorite.add;
            var wrappedAdd = function (where, card) {
                if (card && card.source === HISTORY_SOURCE && (where === 'history' || where === 'viewed' || where === 'continued')) {
                    if (where === 'history') saveRecentCard(card);
                    return;
                }
                return prevAdd.apply(this, arguments);
            };
            wrappedAdd.__glu2Wrapped = true;
            Lampa.Favorite.add = wrappedAdd;
        }
        purgeGlobalFavoriteHistory();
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
        if (html.length > MAX_HTML_SIZE) html = html.substring(0, MAX_HTML_SIZE);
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
                c.glu2Badge = matched + ' / EN';
                c.glu2BadgeType = 'match';
            } else if (g === 'asmr' || g === 'animation' || g === 'music-videos') {
                c.glu2Badge = 'VISUAL';
                c.glu2BadgeType = 'visual';
            } else {
                c.glu2Badge = 'EN';
                c.glu2BadgeType = 'en';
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
        // controls=1&fs=1 сохраняют шестерёнку YouTube (переключение дорожек внутри плеера); cc_load_policy=0 отключает субтитры
        return 'https://www.youtube.com/embed/' + encodeURIComponent(ytId) +
            '?autoplay=1&rel=0&controls=1&fs=1&cc_load_policy=0&enablejsapi=1&hl=' + encodeURIComponent(hl) + orig;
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

    function getGatewayApiBase() {
        var base = DEFAULT_GATEWAY_API;
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                base = Lampa.Storage.get('glutv2_gateway_api', '') || DEFAULT_GATEWAY_API;
            }
        } catch (e) {}
        return safeHttpUrl(base).replace(/\/+$/, '');
    }

    function getHlsApiBase() {
        var base = DEFAULT_HLS_API;
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                base = Lampa.Storage.get('glutv2_hls_api', '') || DEFAULT_HLS_API;
            }
        } catch (e) {}
        return safeHttpUrl(base);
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

    function extractYtAudioTracks(streamingData, prefLang) {
        var out = [], seen = {};
        var fmts = (streamingData && streamingData.adaptiveFormats) || [];
        var pref = String(prefLang || getLampaLang()).toLowerCase().slice(0, 2);
        for (var i = 0; i < fmts.length; i++) {
            var f = fmts[i];
            if (!f || !f.mimeType || f.mimeType.indexOf('audio/') !== 0) continue;
            var t = f.audioTrack;
            var id = (t && t.id) ? String(t.id) : 'orig';
            var code = id.toLowerCase().slice(0, 2);
            if (seen[id]) continue;
            seen[id] = true;
            out.push({
                id: id,
                code: code === 'or' ? 'en' : code,
                name: (t && t.displayName) ? stripTags(t.displayName) : tr('glu2_audio_orig', 'Оригинал'),
                auto: !!(t && t.isAutoDubbed)
            });
        }
        out.sort(function (a, b) {
            var ap = a.code === pref ? 0 : 1;
            var bp = b.code === pref ? 0 : 1;
            return ap - bp;
        });
        return out;
    }

    function ytPostInnertube(ytId, clientCfg, thirdPartyEmbed, callback, metaHeaders) {
        var apiUrl = 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false';
        var bodyObj = { videoId: ytId, context: { client: clientCfg }, contentCheckOk: true, racyCheckOk: true };
        if (thirdPartyEmbed) bodyObj.context.thirdParty = { embedUrl: thirdPartyEmbed };
        var bodyStr = JSON.stringify(bodyObj);
        var nativeHeaders = { 'Content-Type': 'application/json' };
        if (metaHeaders) {
            if (metaHeaders.ua) nativeHeaders['User-Agent'] = metaHeaders.ua;
            if (metaHeaders.headerId) nativeHeaders['X-YouTube-Client-Name'] = metaHeaders.headerId;
            if (metaHeaders.version) nativeHeaders['X-YouTube-Client-Version'] = metaHeaders.version;
        }

        if (isTvOrAndroid() && window.Lampa && Lampa.Reguest) {
            try {
                var net = new Lampa.Reguest();
                net.timeout(CASCADE_TIMEOUT);
                net.native(apiUrl, function (raw) {
                    try { callback(null, typeof raw === 'object' ? raw : JSON.parse(String(raw))); }
                    catch (e) { callback(e, null); }
                }, function () { callback(new Error('innertube native fail'), null); }, bodyStr, {
                    headers: nativeHeaders,
                    dataType: 'text'
                });
                return;
            } catch (e2) {}
        }
        var pBase = getProxyBase();
        if (!pBase) return callback(new Error('no cors proxy'), null);
        var xhr;
        var done = false;
        function finish(err, data) { if (!done) { done = true; callback(err, data); } }
        try { xhr = new XMLHttpRequest(); } catch (e3) { return finish(e3, null); }
        try {
            xhr.open('POST', buildProxyUrl(apiUrl), true);
            xhr.timeout = CASCADE_TIMEOUT;
            xhr.setRequestHeader('Content-Type', 'application/json');
        } catch (e4) { return finish(e4, null); }
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;
            if (xhr.status >= 200 && xhr.status < 300) {
                try { finish(null, JSON.parse(xhr.responseText || '{}')); } catch (ep) { finish(ep, null); }
            } else finish(new Error('HTTP ' + xhr.status), null);
        };
        xhr.onerror = function () { finish(new Error('network'), null); };
        xhr.ontimeout = function () { finish(new Error('timeout'), null); };
        try { xhr.send(bodyStr); } catch (e5) { finish(e5, null); }
    }

    function fetchYtAudioTracks(ytId, prefLang, callback) {
        if (!YT_ID_RE.test(ytId || '')) return callback([]);
        if (yt_tracks_cache[ytId]) return callback(yt_tracks_cache[ytId]);
        var iosClient = { clientName: 'IOS', clientVersion: '20.10.4', deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.3.2.22D82', hl: prefLang || getLampaLang() };
        var iosMeta = { ua: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)', headerId: '5', version: '20.10.4' };
        ytPostInnertube(ytId, iosClient, '', function (err, json) {
            var tracks = (!err && json && json.streamingData) ? extractYtAudioTracks(json.streamingData, prefLang) : [];
            if (!tracks.length && audio_map[ytId] && audio_map[ytId].length) {
                for (var i = 0; i < audio_map[ytId].length; i++) {
                    var c = String(audio_map[ytId][i]).toLowerCase();
                    tracks.push({ id: c, code: c, name: c.toUpperCase(), auto: false });
                }
            }
            if (tracks.length) yt_tracks_cache[ytId] = tracks;
            callback(tracks);
        }, iosMeta);
    }

    function buildDashMpdBlobUrl(sd, prefLang) {
        if (typeof dashjs === 'undefined' || typeof Blob === 'undefined' || !window.URL || !URL.createObjectURL) return '';
        if (isTvOrAndroid()) {
            var pMode = '';
            try { pMode = Lampa.Storage.get('player', ''); } catch (ep) {}
            if (pMode && pMode !== 'inner') return '';
        }
        if (!getProxyBase()) return '';
        var af = (sd && sd.adaptiveFormats) || [];
        var pref = String(prefLang || getLampaLang()).toLowerCase().slice(0, 2);
        var videos = [];
        var audios = [];
        var i;
        for (i = 0; i < af.length; i++) {
            var f = af[i];
            if (!f || !f.url || f.signatureCipher || !f.initRange || !f.indexRange) continue;
            if (!isAllowedHost(f.url)) continue;
            var mime = String(f.mimeType || '').toLowerCase();
            if (mime.indexOf('video/mp4') === 0 && !/av01|vp09|vp9/.test(mime)) {
                videos.push(f);
            } else if (mime.indexOf('audio/mp4') === 0) {
                audios.push(f);
            }
        }
        if (!videos.length || !audios.length) return '';
        videos.sort(function (a, b) {
            return (parseInt(b.height, 10) || 0) - (parseInt(a.height, 10) || 0) || (parseInt(b.bitrate, 10) || 0) - (parseInt(a.bitrate, 10) || 0);
        });
        audios.sort(function (a, b) {
            var ac = (a.audioTrack && a.audioTrack.id) ? String(a.audioTrack.id).toLowerCase().slice(0, 2) : '';
            var bc = (b.audioTrack && b.audioTrack.id) ? String(b.audioTrack.id).toLowerCase().slice(0, 2) : '';
            var ap = ac === pref ? 0 : 1;
            var bp = bc === pref ? 0 : 1;
            return ap - bp || (parseInt(b.bitrate, 10) || 0) - (parseInt(a.bitrate, 10) || 0);
        });
        var bestV = videos[0];
        var durMs = parseInt(bestV.approxDurationMs || (audios[0] && audios[0].approxDurationMs) || 0, 10);
        if (!durMs || durMs <= 0) return '';
        var durStr = (durMs / 1000).toFixed(3);
        var vUrl = buildProxyUrl(bestV.url);
        var xml = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<MPD xmlns="urn:mpeg:dash:schema:mpd:2011" profiles="urn:mpeg:dash:profile:isoff-on-demand:2011" type="static" mediaPresentationDuration="PT' + durStr + 'S" minBufferTime="PT1.5S">',
            '<Period>',
            '<AdaptationSet mimeType="video/mp4" codecs="avc1.640028" subsegmentAlignment="true">',
            '<Representation id="' + esc(bestV.itag) + '" bandwidth="' + esc(bestV.bitrate || 2000000) + '" width="' + esc(bestV.width || 1280) + '" height="' + esc(bestV.height || 720) + '">',
            '<BaseURL>' + esc(vUrl) + '</BaseURL>',
            '<SegmentBase indexRange="' + esc(bestV.indexRange.start) + '-' + esc(bestV.indexRange.end) + '"><Initialization range="' + esc(bestV.initRange.start) + '-' + esc(bestV.initRange.end) + '"/></SegmentBase>',
            '</Representation></AdaptationSet>'
        ];
        var seenLang = {};
        for (i = 0; i < audios.length; i++) {
            var a = audios[i];
            var aCode = (a.audioTrack && a.audioTrack.id) ? String(a.audioTrack.id).toLowerCase().slice(0, 2) : 'en';
            if (seenLang[aCode]) continue;
            seenLang[aCode] = true;
            var aUrl = buildProxyUrl(a.url);
            xml.push('<AdaptationSet mimeType="audio/mp4" codecs="mp4a.40.2" lang="' + esc(aCode) + '" subsegmentAlignment="true">');
            xml.push('<Representation id="' + esc(a.itag) + '" bandwidth="' + esc(a.bitrate || 128000) + '">');
            xml.push('<BaseURL>' + esc(aUrl) + '</BaseURL>');
            xml.push('<SegmentBase indexRange="' + esc(a.indexRange.start) + '-' + esc(a.indexRange.end) + '"><Initialization range="' + esc(a.initRange.start) + '-' + esc(a.initRange.end) + '"/></SegmentBase>');
            xml.push('</Representation></AdaptationSet>');
        }
        xml.push('</Period></MPD>');
        try {
            if (last_dash_blob_url && URL.revokeObjectURL) {
                try { URL.revokeObjectURL(last_dash_blob_url); } catch (er) {}
            }
            var blob = new Blob([xml.join('')], { type: 'application/dash+xml' });
            var blobUrl = URL.createObjectURL(blob);
            last_dash_blob_url = blobUrl;
            return blobUrl + '#.mpd';
        } catch (eb) {
            return '';
        }
    }

    // Гибридный каскад Section 10 (без обязательных контейнеров; ноль долгого кеша URL потоков)
    function resolveHybridCascade(ytId, prefLang, callback) {
        var lang = prefLang || getLampaLang();
        var clients = [
            {
                client: { clientName: 'IOS', clientVersion: '20.10.4', deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.3.2.22D82', hl: lang },
                tp: '',
                meta: { ua: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)', headerId: '5', version: '20.10.4' }
            },
            {
                client: { clientName: 'ANDROID_VR', clientVersion: '1.60.19', deviceMake: 'Oculus', deviceModel: 'Quest 3', androidSdkVersion: 32, osName: 'Android', osVersion: '12', hl: lang },
                tp: '',
                meta: { ua: 'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12; GB) gzip', headerId: '28', version: '1.60.19' }
            },
            {
                client: { clientName: 'WEB_EMBEDDED_PLAYER', clientVersion: '1.20250401.01.00', clientScreen: 'EMBED', hl: lang },
                tp: 'https://glu.tv/',
                meta: { ua: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/129.0.0.0 Safari/537.36', headerId: '56', version: '1.20250401.01.00' }
            },
            {
                client: { clientName: 'WEB', clientVersion: '2.20250101.01.00', hl: lang },
                tp: '',
                meta: { ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/129.0.0.0 Safari/537.36', headerId: '1', version: '2.20250101.01.00' }
            }
        ];
        var ci = 0;
        var diagReason = '';

        function pickCompatMp4(sd) {
            var pf = (sd && sd.formats) || [];
            var best = null;
            for (var i = 0; i < pf.length; i++) {
                var f = pf[i];
                if (!f || !f.url || f.signatureCipher) continue;
                var mime = String(f.mimeType || '').toLowerCase();
                // Для совместимости со старыми Smart TV избегаем AV1/VP9, выбираем H.264 + AAC
                if (/av01|vp09|vp9/.test(mime)) continue;
                if (mime.indexOf('video/mp4') === -1) continue;
                if (!best || (parseInt(f.height, 10) || 0) > (parseInt(best.height, 10) || 0)) best = f;
            }
            return best ? safeHttpUrl(best.url) : '';
        }

        function tryLevelA() {
            if (ci >= clients.length) return tryLevelB();
            var cfg = clients[ci++];
            ytPostInnertube(ytId, cfg.client, cfg.tp, function (err, json) {
                var sd = (!err && json) ? json.streamingData : null;
                if (sd) {
                    var tracks = extractYtAudioTracks(sd, lang);
                    if (tracks.length) yt_tracks_cache[ytId] = tracks;
                    var hls = safeHttpUrl(sd.hlsManifestUrl || '');
                    if (hls && isAllowedHost(hls)) {
                        return callback({ tier: 'A-HLS', url: hls, tracks: tracks });
                    }
                    var mp4 = pickCompatMp4(sd);
                    if (mp4 && isAllowedHost(mp4)) {
                        return callback({ tier: 'A-MP4', url: mp4, tracks: tracks });
                    }
                }
                if (json && json.playabilityStatus && json.playabilityStatus.reason && !diagReason) {
                    diagReason = stripTags(json.playabilityStatus.reason);
                }
                tryLevelA();
            }, cfg.meta);
        }

        function tryLevelB() {
            var gw = getGatewayApiBase();
            if (!gw) return tryLevelC();
            var gwUrl = gw + '/streams/' + encodeURIComponent(ytId);
            xhrGet(gwUrl, function (err, txt) {
                if (!err && txt) {
                    try {
                        var j = JSON.parse(txt);
                        var u = safeHttpUrl(j && (j.hls || j.url || (j.videoStreams && j.videoStreams[0] && j.videoStreams[0].url)));
                        if (u) return callback({ tier: 'B-Gateway', url: u, tracks: yt_tracks_cache[ytId] || [] });
                    } catch (e) {}
                }
                tryLevelC();
            });
        }

        function tryLevelC() {
            var hlsBase = getHlsApiBase();
            if (!hlsBase) return tryLevelD(diagReason || 'нужен PO Token / внешний резолвер');
            var q1080 = buildDirectHlsUrl(ytId, lang, 1080);
            callback({
                tier: 'C-HLS',
                url: q1080,
                quality: {
                    '1080p': q1080,
                    '720p': buildDirectHlsUrl(ytId, lang, 720),
                    '480p': buildDirectHlsUrl(ytId, lang, 480),
                    'Auto': buildDirectHlsUrl(ytId, lang, 0)
                },
                tracks: yt_tracks_cache[ytId] || []
            });
        }

        function tryLevelD(reason) {
            callback({ tier: 'D-Iframe', url: '', reason: reason, tracks: yt_tracks_cache[ytId] || [] });
        }

        tryLevelA();
    }

    function openWatchPage(video, langOverride) {
        if (!video || !video.ytId || !window.Lampa || !Lampa.Activity || !Lampa.Activity.push) return;
        saveRecentCard(video);
        Lampa.Activity.push({
            component: 'glutv2_watch',
            title: video.title || MENU_TITLE,
            video: video,
            ytId: video.ytId,
            langOverride: langOverride || getLampaLang(),
            url: '',
            page: 1
        });
    }

    function getGlobalPlayerSetting() {
        var val = '';
        try {
            if (window.Lampa && Lampa.Storage) {
                if (typeof Lampa.Storage.field === 'function') {
                    val = Lampa.Storage.field('player');
                }
                if ((val == null || val === '') && typeof Lampa.Storage.get === 'function') {
                    val = Lampa.Storage.get('player', 'inner');
                }
            }
        } catch (e) {}
        var norm = String(val == null ? '' : val).replace(/^\s+|\s+$/g, '').toLowerCase();
        return norm || 'inner';
    }

    function isInnerPlayerSetting(p) {
        var norm = String(p == null ? '' : p).replace(/^\s+|\s+$/g, '').toLowerCase();
        return norm === '' || norm === 'inner' || norm === 'lampa' || norm === 'ios';
    }

    function getYtDlpServer() {
        var raw = '';
        try {
            if (window.Lampa && Lampa.Storage && typeof Lampa.Storage.get === 'function') {
                raw = Lampa.Storage.get('glutv2_ytdlp_server', '') || '';
            }
        } catch (e) {}
        var clean = safeHttpUrl(raw);
        return clean ? clean.replace(/\/+$/, '') : '';
    }

    function playViaYtDlpServer(video, server, lang) {
        if (!video || !video.ytId || !YT_ID_RE.test(video.ytId)) return;
        var base = safeHttpUrl(server).replace(/\/+$/, '');
        if (!base) return;
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 2500;
        var id = String(video.ytId);
        var useLang = lang || getLampaLang();
        var rawTitle = video.title || video.name || MENU_TITLE;
        var title = stripTags(rawTitle) || MENU_TITLE;
        var playUrl = base + '/play?id=' + encodeURIComponent(id) +
            '&max_h=1080&lang=' + encodeURIComponent(useLang) + '&codec=h264';
        var subCode = (useLang === 'original') ? 'en' : String(useLang);
        var subsList = [
            {
                label: subCode + ' (YT-DLP)',
                url: base + '/subtitles?id=' + encodeURIComponent(id) + '&lang=' + encodeURIComponent(useLang)
            }
        ];
        if (subCode !== 'en') {
            subsList.push({
                label: 'en',
                url: base + '/subtitles?id=' + encodeURIComponent(id) + '&lang=en'
            });
        }
        var playItem = {
            title: title,
            url: playUrl,
            subtitles: subsList
        };
        saveRecentCard(video);
        try {
            if (window.Lampa && Lampa.Player && typeof Lampa.Player.play === 'function') {
                Lampa.Player.play(playItem);
                if (typeof Lampa.Player.playlist === 'function') {
                    Lampa.Player.playlist([playItem]);
                }
                return;
            }
            throw new Error('Lampa.Player.play unavailable');
        } catch (e) {
            play_lock_until = 0;
            try {
                if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show('YT-DLP: ' + (e && e.message ? e.message : 'fallback'));
                }
            } catch (en) {}
            playYoutubeNative(video, [video]);
        }
    }

    // Как в vkvideo.js: playDirect -> Lampa.Player.play (использует внешний плеер из Настройки -> Плеер)
    function playDirect(video, langOverride, list) {
        if (!video || !video.ytId || !YT_ID_RE.test(video.ytId)) return;
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 4000;
        saveRecentCard(video);

        resolveHybridCascade(video.ytId, langOverride || getLampaLang(), function (res) {
            if (res && res.url && window.Lampa && Lampa.Player && Lampa.Player.play) {
                var playData = {
                    url: res.url,
                    title: video.title || MENU_TITLE,
                    subtitles: []
                };
                if (res.quality) playData.quality = res.quality;
                Lampa.Player.play(playData);
                disableDefaultSubtitles();
                return;
            }
            play_lock_until = 0;
            if (res && res.reason && window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                Lampa.Noty.show('YouTube: ' + res.reason);
            }
            if (
                isTvOrAndroid() &&
                window.Lampa && Lampa.Storage && Lampa.Storage.field &&
                Lampa.Storage.field('player_launch_trailers') == 'youtube' &&
                window.Android && typeof Android.openYoutube === 'function'
            ) {
                Android.openYoutube(video.ytId);
                return;
            }
            playYoutubeNative(video, list);
        });
    }

    function buildYoutubePlayItem(v) {
        if (!v || !v.ytId || !YT_ID_RE.test(v.ytId)) return null;
        var id = String(v.ytId);
        var rawTitle = v.title || v.name || MENU_TITLE;
        var title = (typeof stripTags === 'function' ? stripTags(rawTitle) : String(rawTitle || '').replace(/^\s+|\s+$/g, '')) || MENU_TITLE;
        return {
            title: title,
            subtitle: 'Glu.tv · YouTube',
            id: id,
            youtube: true,
            url: 'https://www.youtube.com/watch?v=' + id,
            thumbnail: 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg',
            timeline: { hash: 'glutv2_' + id, title: title }
        };
    }

    function playYoutubeNative(video, list) {
        if (!video || !video.ytId || !YT_ID_RE.test(video.ytId)) return;
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 2500;
        saveRecentCard(video);

        var chosen = buildYoutubePlayItem(video);
        if (!chosen) {
            play_lock_until = 0;
            return;
        }

        var playlist = [];
        var seen = {};
        var hasChosen = false;
        var src = (list && list.length) ? list : [video];
        for (var i = 0; i < src.length && playlist.length < 50; i++) {
            var item = buildYoutubePlayItem(src[i]);
            if (!item || seen[item.id]) continue;
            seen[item.id] = true;
            if (item.id === chosen.id) hasChosen = true;
            playlist.push(item);
        }
        if (!hasChosen) {
            if (playlist.length >= 50) playlist.pop();
            var chosenClone = buildYoutubePlayItem(video);
            if (chosenClone) playlist.unshift(chosenClone);
        }
        chosen.playlist = playlist;

        try {
            if (window.Lampa && Lampa.Player && typeof Lampa.Player.play === 'function') {
                Lampa.Player.play(chosen);
                if (typeof Lampa.Player.playlist === 'function') {
                    Lampa.Player.playlist(playlist);
                }
                return;
            }
            throw new Error('Lampa.Player.play unavailable');
        } catch (e) {
            play_lock_until = 0;
            try {
                if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show('YouTube player: ' + (e && e.message ? e.message : 'fallback'));
                }
            } catch (en) {}
            var activeComp = '';
            try {
                if (window.Lampa && Lampa.Activity && Lampa.Activity.active) {
                    activeComp = (Lampa.Activity.active() || {}).component || '';
                }
            } catch (ea) {}
            if (activeComp !== 'glutv2_watch') openWatchPage(video);
        }
    }

    function openVideo(video, list) {
        if (!video || !video.ytId) return;
        var gp = getGlobalPlayerSetting();
        if (isInnerPlayerSetting(gp)) {
            playYoutubeNative(video, list);
        } else {
            var server = getYtDlpServer();
            if (server) {
                playViaYtDlpServer(video, server, getLampaLang());
            } else {
                playDirect(video, null, list);
            }
        }
    }

    function openMore(more, title) {
        if (!more || !more.slug) return;
        Lampa.Activity.push({
            component: 'glutv2_section',
            title: title || MENU_TITLE,
            glu2_slug: more.slug,
            url: '',
            page: 1
        });
    }

    function startSearch() {
        if (!window.Lampa || !Lampa.Input) return;
        Lampa.Input.edit({
            title: tr('glu2_search', 'Поиск') + ' ' + MENU_TITLE,
            value: '',
            free: true,
            nosave: true
        }, function (value) {
            value = String(value || '').replace(/^\s+|\s+$/g, '');
            if (!value) return;
            Lampa.Activity.push({
                component: 'glutv2_search',
                title: tr('glu2_search', 'Поиск') + ': ' + value,
                query: value,
                url: '',
                page: 1
            });
        });
    }

    function openCatalog() {
        Lampa.Activity.push({
            component: 'glutv2_main',
            title: tr('glu2_title', MENU_TITLE),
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
            this.html.classList.add('card--glutv2');
            var data = this.data;
            var view = this.html.querySelector('.card__view');
            if (view && data && data.glu2Badge) {
                var b = document.createElement('div');
                b.className = 'card__glu2-badge' +
                    (data.glu2BadgeType === 'match' ? ' card__glu2-badge--match' : '') +
                    (data.glu2BadgeType === 'visual' ? ' card__glu2-badge--visual' : '');
                b.textContent = data.glu2Badge;
                view.appendChild(b);
            }
        }
    };

    function setupCard(card, video, list) {
        if (video.is_search) {
            card.use({
                onCreate: function () {
                    this.html.classList.add('card--glutv2', 'card--glu2-search');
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
            onEnter: function () { openVideo(video, list && list.length ? list : [video]); },
            onFocus: function () {
                if (video.background && window.Lampa && Lampa.Background) {
                    Lampa.Background.change(video.background);
                }
            }
        });
    }

    function makeCardSetup(getList) {
        return function (card, video) {
            var list = null;
            try { list = typeof getList === 'function' ? getList() : getList; } catch (e) {}
            setupCard(card, video, list);
        };
    }

    function setupLine(line, lineData) {
        line.use({
            onMore: function (data) {
                if (data && data.more) openMore(data.more, data.title);
            },
            onInstance: makeCardSetup(function () {
                if (lineData && lineData.results && lineData.results.length) return lineData.results;
                if (line && line.data && line.data.results && line.data.results.length) return line.data.results;
                return null;
            })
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
                var searchCard = { is_search: true, title: tr('glu2_search', 'Поиск'), params: { module: getCardModules() } };
                queue = GLU_GENRES.slice();
                var initial = queue.splice(0, 3);
                loadBatch(initial, function (lines) {
                    var out = [{ title: tr('glu2_search', 'Поиск'), results: [searchCard] }];
                    var recent = getRecentList();
                    if (recent.length) {
                        for (var r = 0; r < recent.length; r++) recent[r].params = { module: getCardModules() };
                        out.push({
                            title: tr('glu2_recent', 'Недавно просмотренное'),
                            results: recent.slice(0, 20),
                            total_pages: 1,
                            more: { slug: 'recent' }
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
                    else reject();
                });
            },
            onInstance: setupLine
        });
        return comp;
    }

    // Движок скролла 1-в-1 из vkvideo.js + антифрод мини-пауза 500-650 мс
    function bindCategoryScroll(comp, loadFn, state, getList) {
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
            onInstance: makeCardSetup(getList)
        });
    }

    function SectionPage(object) {
        object.params = { items: { cols: 4 } };
        var comp = Lampa.Maker.make('Category', object, function (mod) {
            return mod.toggle(mod.MASK.base, 'Pagination');
        });
        var slug = (object && object.glu2_slug) || 'drama';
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
                if (slug === 'recent') {
                    allCards = getRecentList();
                    for (var r = 0; r < allCards.length; r++) allCards[r].params = { module: getCardModules() };
                    return allCards.length ? slicePage() : (state.loading = false, state.hasMore = false, fail());
                }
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

        bindCategoryScroll(comp, loadChunk, state, function () { return allCards; });
        return comp;
    }

    function SearchPage(object) {
        var comp = Lampa.Maker.make('Category', object);
        var foundCards = [];
        comp.use({
            onCreate: function () {
                var self = this;
                gluSearchLocal(object.query, function (err, cards) {
                    if (!err && cards && cards.length) {
                        foundCards = cards;
                        self.build({ results: cards, total_pages: 1 });
                    } else {
                        foundCards = [];
                        self.empty();
                    }
                });
            },
            onInstance: makeCardSetup(function () { return foundCards; })
        });
        return comp;
    }

    function WatchPage(object) {
        this.html = document.createElement('div');
        this.html.className = 'glu2-watch';
        this.iframe = null;
        this.object = object;
        this.curLang = (object && object.langOverride) || getLampaLang();
        this.tracks = [];
    }

    WatchPage.prototype.create = function () {
        var self = this;
        var inner = document.createElement('div');
        inner.className = 'glu2-watch__inner';

        var bar = document.createElement('div');
        bar.className = 'glu2-watch__bar';

        var backBtn = document.createElement('div');
        backBtn.className = 'glu2-watch__btn selector';
        backBtn.textContent = tr('glu2_back', 'Назад');
        backBtn.addEventListener('click', function () { Lampa.Activity.backward(); });
        bar.appendChild(backBtn);

        var audioBtn = document.createElement('div');
        audioBtn.className = 'glu2-watch__btn selector';
        audioBtn.textContent = tr('glu2_audio_btn', 'Озвучка: ') + '...';
        function updateAudioLabel() {
            if (!self.tracks || self.tracks.length < 2) {
                audioBtn.textContent = tr('glu2_audio_orig', 'Оригинал (1 дорожка)');
                return;
            }
            if (getHlsApiBase() || getGatewayApiBase()) {
                var cur = self.tracks[0];
                for (var i = 0; i < self.tracks.length; i++) {
                    if (self.tracks[i].code === self.curLang) { cur = self.tracks[i]; break; }
                }
                audioBtn.textContent = tr('glu2_audio_btn', 'Озвучка: ') + (cur ? cur.name : self.curLang.toUpperCase()) + ' (' + self.tracks.length + ')';
            } else {
                audioBtn.textContent = tr('glu2_audio_in_gear', 'Озвучки: ') + self.tracks.length + tr('glu2_audio_gear_suffix', ' (в ⚙ плеера)');
            }
        }
        fetchYtAudioTracks(this.object.ytId, this.curLang, function (tracks) {
            self.tracks = tracks || [];
            updateAudioLabel();
        });
        audioBtn.addEventListener('click', function () {
            if (!self.tracks || self.tracks.length < 2) {
                if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show(tr('glu2_audio_inplayer', 'Дорожки доступны в плеере (⚙)'));
                }
                return;
            }
            if (window.Lampa && Lampa.Select && Lampa.Select.show) {
                var items = [];
                for (var i = 0; i < self.tracks.length; i++) {
                    items.push({
                        title: self.tracks[i].name + (self.tracks[i].auto ? ' (Auto)' : ''),
                        selected: self.tracks[i].code === self.curLang,
                        track: self.tracks[i]
                    });
                }
                Lampa.Select.show({
                    title: tr('glu2_audio_pick', 'Выбор озвучки'),
                    items: items,
                    onSelect: function (item) {
                        if (!item || !item.track) return;
                        self.curLang = item.track.code || 'ru';
                        updateAudioLabel();
                        play_lock_until = 0;
                        if (getHlsApiBase() || getGatewayApiBase()) {
                            playDirect({ ytId: self.object.ytId, title: (self.object.video && self.object.video.title) || self.object.title || MENU_TITLE }, self.curLang);
                        } else if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                            Lampa.Noty.show(tr('glu2_audio_inplayer', 'Переключите в ⚙ → Звуковая дорожка внутри плеера'));
                        }
                    },
                    onBack: function () { try { Lampa.Controller.toggle('content'); } catch (e) {} }
                });
            }
        });
        bar.appendChild(audioBtn);
        inner.appendChild(bar);

        var playerBox = document.createElement('div');
        playerBox.className = 'glu2-watch__player';
        var iframe = document.createElement('iframe');
        iframe.setAttribute('allowfullscreen', 'true');
        iframe.setAttribute('allow', 'autoplay; fullscreen; encrypted-media; picture-in-picture');
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
        // Перебиваем <meta name="referrer" content="never"> в Lampac ДО установки src (фикс YouTube Error 153)
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        try { iframe.referrerPolicy = 'strict-origin-when-cross-origin'; } catch (e) {}
        var embedUrl = gluBuildEmbedUrl(this.object.ytId, this.curLang);
        if (!safeHttpUrl(embedUrl) || !isAllowedHost(embedUrl)) embedUrl = 'about:blank';
        iframe.src = embedUrl;
        this.iframe = iframe;
        playerBox.appendChild(iframe);
        inner.appendChild(playerBox);

        var titleEl = document.createElement('div');
        titleEl.className = 'glu2-watch__title';
        titleEl.textContent = (this.object.video && this.object.video.title) || this.object.title || '';
        inner.appendChild(titleEl);

        var hintEl = document.createElement('div');
        hintEl.className = 'glu2-watch__hint';
        hintEl.textContent = tr('glu2_audio_hint', 'Для смены озвучки нажмите ⚙ → Звуковая дорожка внутри плеера');
        inner.appendChild(hintEl);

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
        if (typeof Lampa.Search.addSource === 'function' && !Lampa.Search.addSource.__glu2) {
            var orig = Lampa.Search.addSource;
            var wrapped = function (source) {
                normalize(source);
                return orig.apply(this, arguments);
            };
            wrapped.__glu2 = true;
            Lampa.Search.addSource = wrapped;
        }
    }

    function addSearchSource() {
        installSearchProtection();
        if (!window.Lampa || !Lampa.Search || !Lampa.Search.addSource) return;
        var title = tr('glu2_title', MENU_TITLE);
        var reqSeq = 0;
        var lastResults = [];

        Lampa.Search.addSource({
            title: title,
            params: {
                save: true,
                lazy: true,
                start_typing: tr('glu2_search_hint', 'Поиск ИИ-фильмов на Glu.tv'),
                nofound: tr('glu2_search_empty', 'Ничего не найдено')
            },
            search: function (params, oncomplite) {
                var q = (params && params.query ? String(params.query) : '').replace(/^\s+|\s+$/g, '');
                var id = ++reqSeq;
                if (!q) {
                    lastResults = [];
                    return oncomplite([]);
                }
                gluSearchLocal(q, function (err, cards) {
                    if (id !== reqSeq) return;
                    if (err || !cards || !cards.length) {
                        lastResults = [];
                        return oncomplite([]);
                    }
                    lastResults = cards;
                    oncomplite([{ title: title, results: cards, total: cards.length, total_pages: 1 }]);
                });
            },
            onCancel: function () { reqSeq++; },
            onMore: function (params, close) { if (close) close(); },
            onBack: function () {},
            onSelect: function (params, close) {
                if (close) close();
                if (params && params.element) openVideo(params.element, lastResults && lastResults.length ? lastResults : [params.element]);
            }
        });
    }

    // Размещение строго в конце основного списка (выше «Настройки» / «Консоль»)
    function addMenu() {
        var title = tr('glu2_title', MENU_TITLE);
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
            component: 'glutv2',
            name: tr('glu2_title', MENU_TITLE),
            icon: ICON_MENU
        });
        Lampa.SettingsApi.addParam({
            component: 'glutv2',
            param: { name: 'glutv2_ytdlp_server', type: 'input', values: '', default: '' },
            field: {
                name: tr('glu2_ytdlp_name', 'URL локального YT-DLP шлюза (опционально)'),
                description: tr('glu2_ytdlp_descr', 'Для внешних плееров (Vimu/VLC); например http://192.168.1.128:8765')
            }
        });
        if (!isTvOrAndroid()) {
            Lampa.SettingsApi.addParam({
                component: 'glutv2',
                param: { name: 'glutv2_proxy', type: 'input', values: '', default: DEFAULT_PROXY || 'off' },
                field: {
                    name: tr('glu2_proxy_name', 'CORS-прокси (для Web)'),
                    description: tr('glu2_proxy_descr', 'Используется только в браузере; на Android TV запросы идут напрямую')
                }
            });
        }
    }

    function init() {
        initLang();
        installHistoryIsolation();
        var style = document.createElement('style');
        style.textContent = STYLE;
        document.head.appendChild(style);

        Lampa.Component.add('glutv2_main', CatalogPage);
        Lampa.Component.add('glutv2_section', SectionPage);
        Lampa.Component.add('glutv2_search', SearchPage);
        Lampa.Component.add('glutv2_watch', WatchPage);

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

    window.__glutv2_adapter = {
        version: PLUGIN_VERSION,
        svc: SVC_NAME,
        getLampaLang: getLampaLang,
        getTargetAudioLangs: getTargetAudioLangs,
        getGlobalPlayerSetting: getGlobalPlayerSetting,
        isInnerPlayerSetting: isInnerPlayerSetting,
        getYtDlpServer: getYtDlpServer,
        extractVideoId: extractVideoId,
        gluParseGenreHtml: gluParseGenreHtml,
        gluLoadGenre: gluLoadGenre,
        gluSortCards: gluSortCards,
        gluBuildEmbedUrl: gluBuildEmbedUrl,
        buildYoutubePlayItem: buildYoutubePlayItem,
        playYoutubeNative: playYoutubeNative,
        openVideo: openVideo,
        getRecentList: getRecentList,
        saveRecentCard: saveRecentCard,
        isAllowedHost: isAllowedHost,
        safeHttpUrl: safeHttpUrl,
        stripTags: stripTags
    };

    try { installSearchProtection(); } catch (e) {}
    start();
})();
