(function () {
    'use strict';

    if (window.bilibili_lampa_plugin) return;
    window.bilibili_lampa_plugin = true;

    var PLUGIN_VERSION = '1.1.0';
    var SVC_NAME = 'bilibili';
    var MENU_TITLE = 'Bilibili';
    var HISTORY_SOURCE = 'bilibili';
    var PROGRESS_KEY = 'bilibili_progress';
    var RECENT_KEY = 'bili_recent_v1';
    var RECENT_LIMIT = 20;
    var DEFAULT_PROXY = '';
    var TIMEOUT = 15000;
    var THROTTLE_MS = 280;
    var RESOLVE_TTL = 15 * 60 * 1000;

    var ALLOWED_HOSTS = [
        'bilivideo.com',
        'bilivideo.cn',
        'hdslb.com',
        'biliapi.net',
        'bilibili.com'
    ];
    var BILI_AKAMAI_RE = /^upos-[a-z0-9-]+-mirror[a-z0-9-]*\.akamaized\.net$/i;
    var RU_LANGS = ['ru', 'uk', 'be'];
    var BV_RE = /^BV[0-9A-Za-z]+$/;
    var BV_PICK_RE = /BV[0-9A-Za-z]{8,}/;

    var API = {
        POPULAR: 'https://api.bilibili.com/x/web-interface/popular',
        RANKING: 'https://api.bilibili.com/x/web-interface/ranking/v2',
        SEARCH: 'https://api.bilibili.com/x/web-interface/search/type',
        VIEW: 'https://api.bilibili.com/x/web-interface/view',
        PLAYURL: 'https://api.bilibili.com/x/player/playurl',
        PLAYER: 'https://player.bilibili.com/player.html'
    };

    var BILI_SECTIONS = [
        { tid: 181, ruKey: '\u0440\u0443\u0441\u0441\u043a\u0430\u044f \u043e\u0437\u0432\u0443\u0447\u043a\u0430', titleKey: 'bili_sec_movies', fallback: '\u041a\u0438\u043d\u043e \u0438 \u0422\u0412' },
        { tid: 1,   ruKey: '\u0440\u0443\u0441\u0441\u043a\u0430\u044f \u043e\u0437\u0432\u0443\u0447\u043a\u0430', titleKey: 'bili_sec_anime',  fallback: '\u0410\u043d\u0438\u043c\u0435' },
        { tid: 3,   ruKey: '\u043d\u0430 \u0440\u0443\u0441\u0441\u043a\u043e\u043c', titleKey: 'bili_sec_music',  fallback: '\u041c\u0443\u0437\u044b\u043a\u0430' },
        { tid: 4,   ruKey: '\u043d\u0430 \u0440\u0443\u0441\u0441\u043a\u043e\u043c', titleKey: 'bili_sec_games',  fallback: '\u0418\u0433\u0440\u044b' },
        { tid: 36,  ruKey: '\u043d\u0430 \u0440\u0443\u0441\u0441\u043a\u043e\u043c', titleKey: 'bili_sec_tech',   fallback: '\u041d\u0430\u0443\u043a\u0430 \u0438 \u0442\u0435\u0445\u043d\u043e\u043b\u043e\u0433\u0438\u0438' },
        { tid: 177, ruKey: '\u0440\u0443\u0441\u0441\u043a\u0430\u044f \u043e\u0437\u0432\u0443\u0447\u043a\u0430', titleKey: 'bili_sec_doc',    fallback: '\u0414\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u0430\u043b\u044c\u043d\u043e\u0435' },
        { tid: 234, ruKey: '\u0440\u0443\u0441\u0441\u043a\u0438\u0439', titleKey: 'bili_sec_sport',  fallback: '\u0421\u043f\u043e\u0440\u0442' },
        { tid: 223, ruKey: '\u0440\u0443\u0441\u0441\u043a\u0438\u0439', titleKey: 'bili_sec_auto',   fallback: '\u0410\u0432\u0442\u043e' },
        { tid: 211, ruKey: '\u0440\u0443\u0441\u0441\u043a\u0438\u0439', titleKey: 'bili_sec_food',   fallback: '\u0415\u0434\u0430 \u0438 \u043a\u0443\u043b\u0438\u043d\u0430\u0440\u0438\u044f' },
        { tid: 217, ruKey: '\u0440\u0443\u0441\u0441\u043a\u0438\u0439', titleKey: 'bili_sec_animals',fallback: '\u0416\u0438\u0432\u043e\u0442\u043d\u044b\u0435' }
    ];

    var RU_SHELVES = [
        { key: '\u0440\u0443\u0441\u0441\u043a\u0430\u044f \u043e\u0437\u0432\u0443\u0447\u043a\u0430', titleKey: 'bili_shelf_ru_dub', fallback: '\u0420\u0443\u0441\u0441\u043a\u0430\u044f \u043e\u0437\u0432\u0443\u0447\u043a\u0430' },
        { key: '\u0444\u0438\u043b\u044c\u043c \u0440\u0443\u0441\u0441\u043a\u0430\u044f \u043e\u0437\u0432\u0443\u0447\u043a\u0430', titleKey: 'bili_shelf_ru_movies', fallback: '\u0424\u0438\u043b\u044c\u043c\u044b: \u0440\u0443\u0441\u0441\u043a\u0430\u044f \u043e\u0437\u0432\u0443\u0447\u043a\u0430' },
        { key: '\u0434\u043e\u0440\u0430\u043c\u0430 \u0440\u0443\u0441\u0441\u043a\u0430\u044f \u043e\u0437\u0432\u0443\u0447\u043a\u0430', titleKey: 'bili_shelf_ru_drama', fallback: '\u0414\u043e\u0440\u0430\u043c\u044b: \u0440\u0443\u0441\u0441\u043a\u0430\u044f \u043e\u0437\u0432\u0443\u0447\u043a\u0430' }
    ];

    var RU_PATTERNS = [
        { re: /\u0440\u0443\u0441\u0441\u043a\u0430\u044f\s+\u043e\u0437\u0432\u0443\u0447\u043a\u0430/i, w: 120 },
        { re: /\u0440\u0443\u0441\u0441\u043a(\u0430\u044f|\u0438\u0439|\u043e\u0439|\u043e\u0435)\s+(\u0434\u0443\u0431\u043b\u044f\u0436|\u043f\u0435\u0440\u0435\u0432\u043e\u0434)/i, w: 100 },
        { re: /\u043d\u0430\s+\u0440\u0443\u0441\u0441\u043a\u043e\u043c/i, w: 80 },
        { re: /\brus(sian)?[\s\-_]*dub\b/i, w: 70 },
        { re: /\u043e\u0437\u0432\u0443\u0447\u043a\u0430/i, w: 55 },
        { re: /\u0434\u0443\u0431\u043b\u044f\u0436/i, w: 50 },
        { re: /\brussian\b/i, w: 40 }
    ];

    var RU_AUDIO_THRESHOLD = 55;

    // A2: Полифиллы из vkvideo.js (защита Navigator/Controller)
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

    var ICON_MENU = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="2.5" y="5.5" width="19" height="14" rx="3.5" stroke="currentColor" stroke-width="2"/><path d="M7.5 3l2.5 2.5M16.5 3L14 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="12" r="1.4" fill="currentColor"/><circle cx="15" cy="12" r="1.4" fill="currentColor"/></svg>';
    var ICON_SEARCH = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';

    var STYLE = [
        '.items-line .card--bilibili { width: 21em; }',
        '.card--bilibili .card__view { padding-bottom: 56.25%; margin-bottom: 0.7em; }',
        '.card--bilibili .card__img { object-fit: cover; }',
        '.card--bilibili .card__title { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.3; max-height: 2.6em; }',
        '.card--bilibili .card__age { margin-top: 0.35em; font-size: 0.9em; opacity: 0.6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
        '.card__bili-badge { position: absolute; right: 0.6em; bottom: 0.6em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(0, 0, 0, 0.78); font-size: 0.85em; font-weight: 600; line-height: 1.2; color: #fff; }',
        '.card__bili-ru { position: absolute; left: 0.6em; bottom: 0.6em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(0, 161, 214, 0.92); font-size: 0.8em; font-weight: 700; line-height: 1.2; color: #fff; }',
        '.card__bili-progress { position: absolute; left: 0.6em; top: 0.6em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(0, 119, 255, 0.9); font-size: 0.8em; font-weight: 600; line-height: 1.2; color: #fff; z-index: 2; pointer-events: none; }',
        '.card--bili-search .card__view { background: rgba(255, 255, 255, 0.08); }',
        '.card--bili-search svg { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 3em; height: 3em; opacity: 0.8; }',
        '.bili-watch { padding: 0 1.5em 3em; }',
        '.bili-watch__inner { margin: 0 auto; max-width: 72em; }',
        '.bili-watch__player { position: relative; padding-top: 56.25%; background: #000; border-radius: 1em; overflow: hidden; }',
        '.bili-watch__player iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }',
        '.bili-watch__title { margin-top: 0.8em; font-size: 1.5em; font-weight: 600; }',
        '@media screen and (max-width: 480px) { .items-line .card--bilibili { width: 18em; } }'
    ].join('\n');

    // A3: i18n (4 языка: ru, uk, en, be)
    var LANG = {
        bili_title: { ru: 'Bilibili', uk: 'Bilibili', en: 'Bilibili', be: 'Bilibili' },
        bili_search: { ru: 'Поиск', uk: 'Пошук', en: 'Search', be: 'Пошук' },
        bili_search_hint: { ru: 'Введите запрос для поиска в Bilibili', uk: 'Введіть запит для пошуку в Bilibili', en: 'Search videos on Bilibili', be: 'Увядзіце запыт для пошуку ў Bilibili' },
        bili_search_empty: { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', en: 'Nothing found', be: 'Нічога не знойдзена' },
        bili_popular: { ru: 'Популярное', uk: 'Популярне', en: 'Popular', be: 'Папулярнае' },
        bili_shelf_ru_dub: { ru: 'Русская озвучка', uk: 'Російська озвучка', en: 'Russian Dub', be: 'Руская агучка' },
        bili_shelf_ru_movies: { ru: 'Фильмы: русская озвучка', uk: 'Фільми: російська озвучка', en: 'Movies (RU)', be: 'Фільмы: руская агучка' },
        bili_shelf_ru_anime: { ru: 'Аниме: русская озвучка', uk: 'Аніме: російська озвучка', en: 'Anime (RU)', be: 'Анімэ: руская агучка' },
        bili_shelf_ru_drama: { ru: 'Дорамы: русская озвучка', uk: 'Дорами: російська озвучка', en: 'Drama (RU)', be: 'Дорамы: руская агучка' },
        bili_sec_movies: { ru: 'Кино и ТВ', uk: 'Кіно та ТБ', en: 'Movies & TV', be: 'Кіно і ТБ' },
        bili_sec_anime: { ru: 'Аниме', uk: 'Аніме', en: 'Anime', be: 'Анімэ' },
        bili_sec_music: { ru: 'Музыка', uk: 'Музика', en: 'Music', be: 'Музыка' },
        bili_sec_games: { ru: 'Игры', uk: 'Ігри', en: 'Gaming', be: 'Гульні' },
        bili_sec_tech: { ru: 'Наука и технологии', uk: 'Наука та технології', en: 'Knowledge & Tech', be: 'Навука і тэхналогіі' },
        bili_sec_doc: { ru: 'Документальное', uk: 'Документальне', en: 'Documentary', be: 'Дакументальнае' },
        bili_sec_sport: { ru: 'Спорт', uk: 'Спорт', en: 'Sports', be: 'Спорт' },
        bili_sec_auto: { ru: 'Авто', uk: 'Авто', en: 'Cars', be: 'Аўто' },
        bili_sec_food: { ru: 'Еда и кулинария', uk: 'Їжа та кулінарія', en: 'Food', be: 'Ежа і кулінарыя' },
        bili_sec_animals: { ru: 'Животные', uk: 'Тварини', en: 'Animals', be: 'Жывёлы' },
        bili_stream_fail: { ru: 'Bilibili: поток недоступен', uk: 'Bilibili: потік недоступний', en: 'Bilibili: stream unavailable', be: 'Bilibili: паток недаступны' },
        bili_recent: { ru: 'Недавно просмотренное', uk: 'Нещодавно переглянуте', en: 'Recently Watched', be: 'Нядаўна прагледзенае' },
        bili_vlc_hint: { ru: 'Bilibili CDN блокирует UA плеера VLC (403). Задайте CORS-прокси или откройте в DDDPlayer/Vimu', uk: 'Bilibili CDN блокує UA плеєра VLC (403). Вкажіть CORS-проксі або відкрийте у DDDPlayer/Vimu', en: 'Bilibili CDN blocks VLC UA (403). Set CORS proxy or use DDDPlayer/Vimu', be: 'Bilibili CDN блакуе UA плэера VLC (403). Пакажыце CORS-проксі або адкрыйце ў DDDPlayer/Vimu' },
        bili_vlc_inner_hint: { ru: 'Bilibili CDN блокирует VLC/FFmpeg (403) — открыто во встроенном плеере Lampa', uk: 'Bilibili CDN блокує VLC/FFmpeg (403) — відкрито у вбудованому плеєрі Lampa', en: 'Bilibili CDN blocks VLC/FFmpeg (403) — switched to Lampa built-in player', be: 'Bilibili CDN блакуе VLC/FFmpeg (403) — адкрыта ва ўбудаваным плэеры Lampa' },
        bili_vlc_name: { ru: 'Прокси для VLC на Android', uk: 'Проксі для VLC на Android', en: 'Proxy for VLC on Android', be: 'Проксі для VLC на Android' },
        bili_vlc_descr: { ru: 'Обход 403-блокировки User-Agent LibVLC через CORS-прокси', uk: 'Обхід 403-блокування User-Agent LibVLC через CORS-проксі', en: 'Bypass Bilibili 403 on LibVLC User-Agent via CORS proxy', be: 'Абыход 403-блакавання User-Agent LibVLC праз CORS-проксі' },
        bili_vlc_auto: { ru: 'Авто (при выборе VLC)', uk: 'Авто (при виборі VLC)', en: 'Auto (when VLC selected)', be: 'Аўта (пры выбары VLC)' },
        bili_vlc_always: { ru: 'Всегда через прокси на ТВ', uk: 'Завжди через проксі на ТБ', en: 'Always proxy on TV', be: 'Заўсёды праз проксі на ТБ' },
        bili_vlc_off: { ru: 'Отключено', uk: 'Вимкнено', en: 'Off', be: 'Адключана' },
        bili_proxy_name: { ru: 'CORS-прокси (для Web / VLC)', uk: 'CORS-проксі (для Web / VLC)', en: 'CORS Proxy (Web / VLC)', be: 'CORS-проксі (для Web / VLC)' },
        bili_proxy_descr: { ru: 'Используется в браузере и для обхода 403 в VLC; в DDDPlayer/Vimu работает напрямую', uk: 'Використовується в браузері та для обходу 403 у VLC; у DDDPlayer/Vimu напряму', en: 'Used on Web & for VLC 403 bypass; DDDPlayer/Vimu play directly', be: 'Выкарыстоўваецца ў браўзеры і для абыходу 403 у VLC; у DDDPlayer/Vimu наўпрост' }
    };

    var api_queue = [];
    var api_busy = false;
    var api_last_ts = 0;
    var resolve_cache = {};
    var play_lock_until = 0;
    var direct_broken = false;
    var card_modules = null;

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

    // Языковой переключатель пользователя: ru/uk/be -> true, en -> false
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

    // A4-A9: Security Perimeter
    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function stripHtml(s) {
        if (s == null) return '';
        return String(s)
            .replace(/<[^>]*>/g, '')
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
        if (BILI_AKAMAI_RE.test(host)) return true;
        for (var i = 0; i < ALLOWED_HOSTS.length; i++) {
            var d = ALLOWED_HOSTS[i];
            if (host === d) return true;
            if (host.length > d.length + 1 && host.substring(host.length - d.length - 1) === '.' + d) return true;
        }
        return false;
    }

    function fixCdnUrl(url) {
        var s = safeHttpUrl(url);
        if (!s) return '';
        if (s.indexOf('http://') === 0) s = 'https://' + s.substring(7);
        return isAllowedHost(s) ? s : '';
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

    function toSeconds(d) {
        if (typeof d === 'number' && isFinite(d)) return d > 0 ? Math.round(d) : 0;
        var s = String(d == null ? '' : d);
        if (s.indexOf(':') !== -1) {
            var p = s.split(':');
            var t = 0;
            for (var i = 0; i < p.length; i++) t = t * 60 + (parseInt(p[i], 10) || 0);
            return t;
        }
        var n = parseInt(s, 10);
        return n > 0 ? n : 0;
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

    function cyrCount(s) {
        var m = String(s == null ? '' : s).match(/[\u0400-\u04FF]/g);
        return m ? m.length : 0;
    }

    function scoreRuAudio(item) {
        if (!item) return 0;
        if (typeof item.ruScore === 'number') return item.ruScore;
        var title = stripHtml(item.title || item.name || '');
        var desc = stripHtml(item.desc || item.description || item.dynamic || '');
        var tags = typeof item.tag === 'string' ? item.tag : '';
        var hay = (title + ' ' + desc + ' ' + tags).toLowerCase();
        var score = 0;
        for (var i = 0; i < RU_PATTERNS.length; i++) {
            if (RU_PATTERNS[i].re.test(hay)) score += RU_PATTERNS[i].w;
        }
        var tc = cyrCount(title);
        if (tc >= 4) score += 60;
        else if (tc >= 1) score += 20;
        if (cyrCount(desc) >= 10) score += 15;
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

    // Принудительное отключение субтитров по умолчанию в плеере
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

    // A10: Очередь запросов + транспорт (native на TV, auto-proxy на Web)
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
                p = Lampa.Storage.get('bilibili_proxy', '') || '';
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

    function biliFetchJson(url, callback) {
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
                        if (json && (json.code === undefined || json.code === 0)) return done(null, json);
                        done(new Error('bili native error'), null);
                    }, function () {
                        done(new Error('bili native fail'), null);
                    }, false, {
                        dataType: 'text',
                        headers: {
                            'Referer': 'https://www.bilibili.com/',
                            'Cookie': 'buvid3=12345678-1234-1234-1234-123456789012infoc'
                        }
                    });
                    return;
                } catch (e) {}
            }

            function tryProxy() {
                var pUrl = buildProxyUrl(url);
                xhrGet(pUrl, function (err, text) {
                    if (err) return done(err, null);
                    var json = parseJsonSafe(text);
                    if (!json || (json.code !== undefined && json.code !== 0)) {
                        return done(new Error('bili proxy bad json'), null);
                    }
                    done(null, json);
                });
            }

            if (direct_broken) {
                tryProxy();
                return;
            }

            xhrGet(url, function (err, text) {
                if (err) {
                    direct_broken = true;
                    tryProxy();
                    return;
                }
                var json = parseJsonSafe(text);
                if (!json || (json.code !== undefined && json.code !== 0)) {
                    direct_broken = true;
                    tryProxy();
                    return;
                }
                done(null, json);
            });
        });
    }

    // B8: Mapper
    function biliToCard(video) {
        if (!video) return null;
        var src = String(video.bvid || video.arcurl || '');
        var m = BV_PICK_RE.exec(src);
        var bvid = m ? m[0] : '';
        if (!bvid || !BV_RE.test(bvid)) return null;

        var title = stripHtml(video.title || video.name || '') || bvid;
        var poster = fixCdnUrl(video.pic || video.cover || '');
        var duration = toSeconds(video.duration || (video.pages && video.pages[0] && video.pages[0].duration));
        var cid = parseInt(video.cid, 10) || 0;
        var author = stripHtml((video.owner && video.owner.name) || video.author || '');
        var ruScore = scoreRuAudio({
            title: title,
            desc: video.desc || video.description || '',
            tag: video.tag || ''
        });
        var ruAudio = ruScore >= RU_AUDIO_THRESHOLD;

        return {
            id: bvid,
            bvid: bvid,
            cid: cid,
            source: HISTORY_SOURCE,
            title: title,
            name: title,
            img: poster,
            poster: poster,
            background: poster,
            duration: duration,
            channel: author,
            ruScore: ruScore,
            ru_audio: ruAudio,
            params: { module: getCardModules() }
        };
    }

    function getCardModules() {
        if (!card_modules && window.Lampa && Lampa.Card && Lampa.Card.module) {
            card_modules = Lampa.Card.module('Card');
        }
        return card_modules;
    }

    function biliSearch(keyword, page, callback, tid) {
        keyword = String(keyword || '').replace(/^\s+|\s+$/g, '');
        if (!keyword) return callback(null, []);
        page = parseInt(page, 10) || 1;
        var url = API.SEARCH + '?search_type=video&keyword=' + encodeURIComponent(keyword) + '&page=' + page + '&page_size=20';
        if (tid > 0) url += '&tids=' + encodeURIComponent(tid);

        biliFetchJson(url, function (err, json) {
            if (err || !json || !json.data) return callback(err, []);
            var list = json.data.result || [];
            var cards = [];
            for (var i = 0; i < list.length; i++) {
                var it = list[i];
                if (!it || (it.type && it.type !== 'video')) continue;
                var card = biliToCard(it);
                if (card) cards.push(card);
            }
            callback(null, sortByLangPriority(cards));
        });
    }

    function biliLoadSectionDef(def, page, callback) {
        if (def.kind === 'search') {
            biliSearch(def.key, page || 1, callback, def.tid || 0);
            return;
        }
        if (def.kind === 'popular') {
            biliFetchJson(API.POPULAR + '?ps=20&pn=' + (page || 1), function (err, json) {
                var cards = [];
                if (!err && json && json.data && json.data.list) {
                    for (var k = 0; k < json.data.list.length; k++) {
                        var c = biliToCard(json.data.list[k]);
                        if (c) cards.push(c);
                    }
                }
                callback(err, cards);
            });
            return;
        }
        if (def.kind === 'ranking') {
            biliFetchJson(API.RANKING + '?rid=' + encodeURIComponent(def.tid) + '&type=all', function (err, json) {
                var cards = [];
                if (!err && json && json.data && json.data.list) {
                    var start = ((page || 1) - 1) * 20;
                    var list = json.data.list.slice(start, start + 20);
                    for (var k = 0; k < list.length; k++) {
                        var c = biliToCard(list[k]);
                        if (c) cards.push(c);
                    }
                }
                callback(err, cards);
            });
            return;
        }
        callback(null, []);
    }

    function biliBuildEmbedUrl(bvid, cid) {
        if (!BV_RE.test(bvid || '')) return '';
        var u = API.PLAYER + '?bvid=' + encodeURIComponent(bvid);
        if (cid > 0) u += '&cid=' + encodeURIComponent(cid);
        // danmaku=0 отключает бегущие субтитры/комментарии по умолчанию
        u += '&high_quality=1&autoplay=1&danmaku=0&as_wide=1&p=1';
        return isAllowedHost(u) ? u : '';
    }

    function biliResolveStream(card, callback) {
        var bvid = card && card.bvid;
        if (!bvid || !BV_RE.test(bvid)) return callback(new Error('invalid bvid'), null);

        var cached = resolve_cache[bvid];
        if (cached && (Date.now() - cached.ts < RESOLVE_TTL)) {
            return callback(null, cached.data);
        }

        function fetchPlay(cid) {
            var embed = biliBuildEmbedUrl(bvid, cid);
            var url = API.PLAYURL + '?bvid=' + encodeURIComponent(bvid) + '&cid=' + encodeURIComponent(cid) + '&qn=64&fnval=1&platform=html5&high_quality=1';
            biliFetchJson(url, function (err, json) {
                var streamUrl = '';
                if (!err && json && json.data && json.data.durl && json.data.durl.length) {
                    streamUrl = fixCdnUrl(json.data.durl[0].url);
                }
                if (streamUrl) {
                    var res = { url: streamUrl, embed: embed, type: 'mp4', bvid: bvid, cid: cid };
                    resolve_cache[bvid] = { ts: Date.now(), data: res };
                    return callback(null, res);
                }
                callback(null, { url: '', embed: embed, type: 'embed', bvid: bvid, cid: cid });
            });
        }

        var cid = parseInt(card.cid, 10) || 0;
        if (cid > 0) return fetchPlay(cid);

        biliFetchJson(API.VIEW + '?bvid=' + encodeURIComponent(bvid), function (err, json) {
            if (err || !json || !json.data) {
                return callback(null, { url: '', embed: biliBuildEmbedUrl(bvid, 0), type: 'embed', bvid: bvid, cid: 0 });
            }
            var c = parseInt(json.data.cid, 10) || parseInt(json.data.pages && json.data.pages[0] && json.data.pages[0].cid, 10) || 0;
            if (!c) return callback(null, { url: '', embed: biliBuildEmbedUrl(bvid, 0), type: 'embed', bvid: bvid, cid: 0 });
            card.cid = c;
            fetchPlay(c);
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
        if (!card || !card.bvid) return;
        var item = {
            id: String(card.bvid),
            bvid: String(card.bvid),
            cid: parseInt(card.cid, 10) || 0,
            source: HISTORY_SOURCE,
            title: stripHtml(card.title || card.name || ''),
            name: stripHtml(card.title || card.name || ''),
            img: safeHttpUrl(card.img || card.poster || ''),
            poster: safeHttpUrl(card.poster || card.img || ''),
            background: safeHttpUrl(card.background || card.poster || ''),
            duration: parseInt(card.duration, 10) || 0,
            channel: stripHtml(card.channel || ''),
            ru_audio: !!card.ru_audio
        };
        var list = getRecentList();
        var out = [item];
        for (var i = 0; i < list.length; i++) {
            if (list[i] && String(list[i].bvid || list[i].id) !== item.bvid) out.push(list[i]);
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
        if (window.Lampa && Lampa.Favorite && typeof Lampa.Favorite.add === 'function' && !Lampa.Favorite.add.__biliWrapped) {
            var prevAdd = Lampa.Favorite.add;
            var wrappedAdd = function (where, card) {
                if (card && card.source === HISTORY_SOURCE && (where === 'history' || where === 'viewed' || where === 'continued')) {
                    if (where === 'history') saveRecentCard(card);
                    return;
                }
                return prevAdd.apply(this, arguments);
            };
            wrappedAdd.__biliWrapped = true;
            Lampa.Favorite.add = wrappedAdd;
        }
        purgeGlobalFavoriteHistory();
    }

    // Прогресс
    function getProgressMap() {
        try { return Lampa.Storage.get(PROGRESS_KEY, {}) || {}; } catch (e) { return {}; }
    }

    function getSavedProgress(video) {
        var map = getProgressMap();
        return (video && video.bvid && map[video.bvid]) || null;
    }

    function isBlockedExternalPlayer() {
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                var pa = String(Lampa.Storage.get('player_android', '') || '');
                var p = String(Lampa.Storage.get('player', '') || '');
                var nw = String(Lampa.Storage.get('player_nw_path', '') || '');
                var re = /(?:^|[\\\/_.\-\s])(vlc|libvlc|kmplayer|lavf|ffmpeg|ffplay)(?:\.exe|$|[\\\/_.\-\s])/i;
                if (re.test(pa) || re.test(p)) return true;
                if (p === 'other' && re.test(nw)) return true;
            }
        } catch (e) {}
        return false;
    }

    var bili_no_ref_active = false;
    function installBiliVideoNoReferrer() {
        bili_no_ref_active = true;
        function applyNoRef() {
            if (!bili_no_ref_active) return;
            try {
                var vids = document.querySelectorAll('video.player-video__video, video');
                for (var i = 0; i < vids.length; i++) {
                    vids[i].referrerPolicy = 'no-referrer';
                    vids[i].setAttribute('referrerpolicy', 'no-referrer');
                }
            } catch (e) {}
        }
        applyNoRef();
        try {
            if (window.Lampa && Lampa.PlayerVideo && Lampa.PlayerVideo.listener && !Lampa.PlayerVideo.listener.__biliNoRef) {
                Lampa.PlayerVideo.listener.__biliNoRef = true;
                Lampa.PlayerVideo.listener.follow('create', function () { applyNoRef(); });
            }
            if (window.Lampa && Lampa.Player && Lampa.Player.listener && !Lampa.Player.listener.__biliNoRefOff) {
                Lampa.Player.listener.__biliNoRefOff = true;
                Lampa.Player.listener.follow('destroy', function () { bili_no_ref_active = false; });
            }
        } catch (e2) {}
    }

    // Плеер (прямой MP4 + заголовки для Android + обход 403 для VLC/FFmpeg)
    function playDirect(video) {
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 5000;

        biliResolveStream(video, function (err, res) {
            if (!err && res && res.url && window.Lampa && Lampa.Player) {
                saveRecentCard(video);
                var playUrl = res.url;
                var vlcMode = 'auto';
                try {
                    if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                        vlcMode = Lampa.Storage.get('bilibili_vlc_proxy', 'auto') || 'auto';
                    }
                } catch (e) {}
                var pBase = safeHttpUrl(getProxyBase());
                var blockedExt = isBlockedExternalPlayer();
                var forceInner = false;
                if (pBase && (vlcMode === 'always' || (vlcMode === 'auto' && blockedExt))) {
                    playUrl = buildProxyUrl(res.url);
                } else if (!pBase && blockedExt && vlcMode !== 'off') {
                    forceInner = true;
                }

                var playData = {
                    url: playUrl,
                    title: video.title,
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
                        'Referer': 'https://www.bilibili.com/'
                    },
                    subtitles: []
                };
                if (forceInner) {
                    playData.launch_player = 'inner';
                    installBiliVideoNoReferrer();
                    if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                        Lampa.Noty.show(tr('bili_vlc_inner_hint', 'Bilibili CDN блокирует VLC/FFmpeg (403) — открыто во встроенном плеере Lampa'));
                    }
                }
                Lampa.Player.play(playData);
                disableDefaultSubtitles();
                return;
            }
            play_lock_until = 0;
            if (res && res.embed && !isTvOrAndroid()) {
                saveRecentCard(video);
                Lampa.Activity.push({
                    component: 'bilibili_watch',
                    title: video.title,
                    video: video,
                    embed: res.embed,
                    url: '',
                    page: 1
                });
                return;
            }
            if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                Lampa.Noty.show(tr('bili_stream_fail', 'Bilibili: поток недоступен'));
            }
        });
    }

    function openVideo(video) {
        playDirect(video);
    }

    function startSearch() {
        if (!window.Lampa || !Lampa.Input) return;
        Lampa.Input.edit({
            title: tr('bili_search', 'Поиск') + ' Bilibili',
            value: '',
            free: true,
            nosave: true
        }, function (value) {
            value = String(value || '').replace(/^\s+|\s+$/g, '');
            if (!value) return;
            Lampa.Activity.push({
                component: 'bilibili_search',
                title: tr('bili_search', 'Поиск') + ': ' + value,
                query: value,
                url: '',
                page: 1
            });
        });
    }

    function openCatalog() {
        Lampa.Activity.push({
            component: 'bilibili_main',
            title: tr('bili_title', MENU_TITLE),
            url: '',
            page: 1
        });
    }

    // UI: Карточка (как в vkvideo.js)
    var CardView = {
        onCreate: function () {
            this.html.classList.add('card--bilibili');
            var data = this.data;
            var view = this.html.querySelector('.card__view');
            if (view) {
                var durText = formatDuration(data.duration);
                if (durText) {
                    var badge = document.createElement('div');
                    badge.className = 'card__bili-badge';
                    badge.textContent = durText;
                    view.appendChild(badge);
                }
                if (shouldPrioritizeRuAudio() && data.ru_audio) {
                    var ruTag = document.createElement('div');
                    ruTag.className = 'card__bili-ru';
                    ruTag.textContent = 'RU';
                    view.appendChild(ruTag);
                }
                var prog = getSavedProgress(data);
                if (prog && prog.percent > 0) {
                    var pBadge = document.createElement('div');
                    pBadge.className = 'card__bili-progress';
                    pBadge.textContent = prog.percent + '%';
                    view.appendChild(pBadge);
                }
            }
            var meta = this.html.querySelector('.card__age');
            if (meta && data.channel) {
                meta.textContent = data.channel;
            }
        }
    };

    function setupCard(card, video) {
        if (video.is_search) {
            card.use({
                onCreate: function () {
                    this.html.classList.add('card--bilibili', 'card--bili-search');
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
        if (!more || !more.def) return;
        Lampa.Activity.push({
            component: 'bilibili_section',
            title: title || tr('bili_title', MENU_TITLE),
            def: more.def,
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

    function buildBiliShelfDefs() {
        var defs = [];
        var i;
        if (shouldPrioritizeRuAudio()) {
            for (i = 0; i < RU_SHELVES.length; i++) {
                defs.push({
                    kind: 'search',
                    key: RU_SHELVES[i].key,
                    tid: 0,
                    title: tr(RU_SHELVES[i].titleKey, RU_SHELVES[i].fallback)
                });
            }
            for (i = 0; i < BILI_SECTIONS.length; i++) {
                defs.push({
                    kind: 'search',
                    key: BILI_SECTIONS[i].ruKey,
                    tid: BILI_SECTIONS[i].tid,
                    title: tr(BILI_SECTIONS[i].titleKey, BILI_SECTIONS[i].fallback)
                });
            }
        } else {
            // EN и другие языки: оригинальные разделы Bilibili без русской сортировки и выборки
            defs.push({
                kind: 'popular',
                title: tr('bili_popular', 'Popular')
            });
            for (i = 0; i < BILI_SECTIONS.length; i++) {
                defs.push({
                    kind: 'ranking',
                    tid: BILI_SECTIONS[i].tid,
                    title: tr(BILI_SECTIONS[i].titleKey, BILI_SECTIONS[i].fallback)
                });
            }
        }
        return defs;
    }

    // Главная страница каталога (с разделами Bilibili, ленивым скроллом и кнопкой «Ещё»)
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
                    biliLoadSectionDef(def, 1, function (err, cards) {
                        if (!err && cards && cards.length) {
                            lines[idx] = {
                                title: def.title,
                                results: cards,
                                total_pages: 2,
                                more: { def: def }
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
                    title: tr('bili_search', 'Поиск'),
                    params: { module: getCardModules() }
                };
                queue = buildBiliShelfDefs();
                var initial = queue.splice(0, 3);
                loadBatch(initial, function (lines) {
                    var out = [{ title: tr('bili_search', 'Поиск'), results: [searchCard] }];
                    var recent = getRecentList();
                    if (recent.length) {
                        for (var r = 0; r < recent.length; r++) recent[r].params = { module: getCardModules() };
                        out.push({
                            title: tr('bili_recent', 'Недавно просмотренное'),
                            results: recent.slice(0, 20),
                            total_pages: 1,
                            more: { def: { kind: 'recent', title: tr('bili_recent', 'Недавно просмотренное') } }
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
        var seen = {};
        var state = { currentPage: 1, hasMore: true, loading: false };
        function loadChunk(done, fail) {
            if (state.loading || !state.hasMore) return fail();
            state.loading = true;
            var pageToLoad = state.currentPage;
            var pause = pageToLoad > 1 ? (SCROLL_PAUSE_MS + Math.floor(Math.random() * 180)) : 0;
            setTimeout(function () {
                if (object.def && object.def.kind === 'recent') {
                    var rec = getRecentList();
                    for (var r = 0; r < rec.length; r++) rec[r].params = { module: getCardModules() };
                    state.loading = false;
                    state.hasMore = false;
                    if (!rec.length) return fail();
                    state.currentPage = 2;
                    return done({ results: rec, total_pages: 1 });
                }
                biliLoadSectionDef(object.def || { kind: 'popular' }, pageToLoad, function (err, cards) {
                    state.loading = false;
                    if (err || !cards || !cards.length) { state.hasMore = false; return fail(); }
                    var fresh = [];
                    for (var i = 0; i < cards.length; i++) {
                        if (!seen[cards[i].id]) { seen[cards[i].id] = true; fresh.push(cards[i]); }
                    }
                    state.currentPage = pageToLoad + 1;
                    state.hasMore = cards.length >= 10 && pageToLoad < 50;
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
            var pause = pageToLoad > 1 ? (SCROLL_PAUSE_MS + Math.floor(Math.random() * 180)) : 0;
            setTimeout(function () {
                biliSearch(object.query, pageToLoad, function (err, cards) {
                    state.loading = false;
                    if (err || !cards || !cards.length) { state.hasMore = false; return fail(); }
                    var fresh = [];
                    for (var i = 0; i < cards.length; i++) {
                        if (!seen[cards[i].id]) { seen[cards[i].id] = true; fresh.push(cards[i]); }
                    }
                    state.currentPage = pageToLoad + 1;
                    state.hasMore = cards.length >= 10 && pageToLoad < 50;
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
        this.html.className = 'bili-watch';
        this.iframe = null;
        this.object = object;
    }

    WatchPage.prototype.create = function () {
        var inner = document.createElement('div');
        inner.className = 'bili-watch__inner';
        var playerBox = document.createElement('div');
        playerBox.className = 'bili-watch__player';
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
        titleEl.className = 'bili-watch__title';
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

    // A15-A16: Меню, Настройки, Поиск + защита
    function installSearchProtection() {
        if (!window.Lampa || !Lampa.Search) return;
        function normalize(source) {
            if (!source || typeof source !== 'object') return source;
            if (!source.params || typeof source.params !== 'object') source.params = {};
            return source;
        }
        if (typeof Lampa.Search.addSource === 'function' && !Lampa.Search.addSource.__bili) {
            var orig = Lampa.Search.addSource;
            var wrapped = function (source) {
                normalize(source);
                return orig.apply(this, arguments);
            };
            wrapped.__bili = true;
            Lampa.Search.addSource = wrapped;
        }
    }

    function addSearchSource() {
        installSearchProtection();
        if (!window.Lampa || !Lampa.Search || !Lampa.Search.addSource) return;
        var title = tr('bili_title', MENU_TITLE);
        var reqSeq = 0;

        Lampa.Search.addSource({
            title: title,
            params: {
                save: true,
                lazy: true,
                start_typing: tr('bili_search_hint', 'Введите запрос для поиска в Bilibili'),
                nofound: tr('bili_search_empty', 'Ничего не найдено')
            },
            search: function (params, oncomplite) {
                var q = (params && params.query ? String(params.query) : '').replace(/^\s+|\s+$/g, '');
                var id = ++reqSeq;
                if (!q) return oncomplite([]);
                biliSearch(q, 1, function (err, cards) {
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
        var title = tr('bili_title', MENU_TITLE);
        var sort = Lampa.Storage.get('menu_sort', []);
        var migrated = Lampa.Storage.get('bili_menu_bottom_v1', false);
        var idx = sort.indexOf(title);
        if (!migrated && idx >= 0) {
            sort.splice(idx, 1);
            idx = -1;
            Lampa.Storage.set('bili_menu_bottom_v1', true);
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
            component: 'bilibili',
            name: tr('bili_title', MENU_TITLE),
            icon: ICON_MENU
        });
        Lampa.SettingsApi.addParam({
            component: 'bilibili',
            param: { name: 'bilibili_proxy', type: 'input', values: '', default: DEFAULT_PROXY },
            field: {
                name: tr('bili_proxy_name', 'CORS-прокси (для Web / VLC)'),
                description: tr('bili_proxy_descr', 'Используется в браузере и для обхода 403 в VLC; в DDDPlayer/Vimu работает напрямую')
            }
        });
        Lampa.SettingsApi.addParam({
            component: 'bilibili',
            param: {
                name: 'bilibili_vlc_proxy',
                type: 'select',
                values: {
                    auto: tr('bili_vlc_auto', 'Авто (при выборе VLC)'),
                    always: tr('bili_vlc_always', 'Всегда через прокси на ТВ'),
                    off: tr('bili_vlc_off', 'Отключено')
                },
                default: 'auto'
            },
            field: {
                name: tr('bili_vlc_name', 'Прокси для VLC на Android'),
                description: tr('bili_vlc_descr', 'Обход 403-блокировки User-Agent LibVLC через CORS-прокси')
            }
        });
    }

    function init() {
        initLang();
        installHistoryIsolation();
        var style = document.createElement('style');
        style.textContent = STYLE;
        document.head.appendChild(style);

        Lampa.Component.add('bilibili_main', CatalogPage);
        Lampa.Component.add('bilibili_section', SectionPage);
        Lampa.Component.add('bilibili_search', SearchPage);
        Lampa.Component.add('bilibili_watch', WatchPage);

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

    // Экспорт адаптера для автотестов
    window.__bilibili_adapter = {
        version: PLUGIN_VERSION,
        svc: SVC_NAME,
        shouldPrioritizeRuAudio: shouldPrioritizeRuAudio,
        scoreRuAudio: scoreRuAudio,
        sortByLangPriority: sortByLangPriority,
        biliToCard: biliToCard,
        biliSearch: biliSearch,
        biliResolveStream: biliResolveStream,
        biliBuildEmbedUrl: biliBuildEmbedUrl,
        isBlockedExternalPlayer: isBlockedExternalPlayer,
        getRecentList: getRecentList,
        saveRecentCard: saveRecentCard,
        isAllowedHost: isAllowedHost,
        safeHttpUrl: safeHttpUrl,
        stripHtml: stripHtml,
        esc: esc
    };

    try { installSearchProtection(); } catch (e) {}
    start();
})();
