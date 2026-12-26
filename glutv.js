(function () {
    'use strict';

    if (window.glutv_lampa_plugin) return;
    window.glutv_lampa_plugin = true;

    var PLUGIN_VERSION = '3.2.0';
    var SVC_NAME = 'glutv';
    var MENU_TITLE = 'Glu.tv AI';
    var HISTORY_SOURCE = 'glutv';
    var RECENT_KEY = 'glu_recent_v1';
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
        { slug: 'new',            titleKey: 'glu_g_new',      fallback: 'Новинки ИИ-кино' },
        { slug: 'full-movies',    titleKey: 'glu_g_full',     fallback: 'Полные ИИ-фильмы' },
        { slug: 'festival-films', titleKey: 'glu_g_fest',     fallback: 'Фестивальное ИИ-кино' },
        { slug: 'drama',          titleKey: 'glu_g_drama',    fallback: 'Драма' },
        { slug: 'sci-fi',         titleKey: 'glu_g_scifi',    fallback: 'Фантастика' },
        { slug: 'action',         titleKey: 'glu_g_action',   fallback: 'Экшен' },
        { slug: 'romance',        titleKey: 'glu_g_romance',  fallback: 'Мелодрама' },
        { slug: 'animation',      titleKey: 'glu_g_anim',     fallback: 'Анимация (визуал)' },
        { slug: 'fantasy',        titleKey: 'glu_g_fantasy',  fallback: 'Фэнтези' },
        { slug: 'horror',         titleKey: 'glu_g_horror',   fallback: 'Ужасы' },
        { slug: 'comedy',         titleKey: 'glu_g_comedy',   fallback: 'Комедия' },
        { slug: 'documentary',    titleKey: 'glu_g_doc',      fallback: 'Документальное' },
        { slug: 'pov',            titleKey: 'glu_g_pov',      fallback: 'POV-видео' },
        { slug: 'music-videos',   titleKey: 'glu_g_music',    fallback: 'Музыкальные клипы' },
        { slug: 'asmr',           titleKey: 'glu_g_asmr',     fallback: 'ASMR (без слов)' },
        { slug: 'historical',     titleKey: 'glu_g_hist',     fallback: 'Исторические' },
        { slug: 'disaster',       titleKey: 'glu_g_disaster', fallback: 'Катастрофы' },
        { slug: 'sports',         titleKey: 'glu_g_sports',   fallback: 'Спорт' },
        { slug: 'ads',            titleKey: 'glu_g_ads',      fallback: 'ИИ-реклама' },
        { slug: 'shorts',         titleKey: 'glu_g_shorts',   fallback: 'Короткометражки' },
        { slug: 'all',            titleKey: 'glu_g_all',      fallback: 'Все фильмы Glu.tv' }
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
        '.glu-watch__btn { padding: 0.5em 1em; border-radius: 0.5em; background: rgba(255,255,255,0.12); color: #fff; font-weight: 600; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; }',
        '.glu-watch__btn.focus, .glu-watch__btn:hover { background: #fff; color: #000; }',
        '.glu-watch__player { position: relative; padding-top: 56.25%; background: #000; border-radius: 1em; overflow: hidden; }',
        'body.selectbox--open .glu-watch__player { display: none !important; }',
        '.glu-watch__player iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }',
        '.glu-watch__title { margin-top: 0.8em; font-size: 1.5em; font-weight: 600; }',
        '.glu-watch__hint { margin-top: 0.45em; font-size: 1.05em; opacity: 0.72; }',
        '.glu-yt-overlay { position: fixed; left: 0; top: 0; right: 0; bottom: 0; z-index: 9999; background: #000; overflow: hidden; }',
        '.glu-yt-frame { position: absolute; left: 0; top: -300px; -webkit-transform-origin: left top; transform-origin: left top; -webkit-transform: scale(0.5); transform: scale(0.5); pointer-events: none; }',
        '.glu-yt-frame iframe { width: 100%; height: 100%; border: 0; pointer-events: none; }',
        '.glu-yt-status { position: absolute; top: 50%; left: 50%; -webkit-transform: translate(-50%, -50%); transform: translate(-50%, -50%); padding: 0.7em 1.3em; border-radius: 0.6em; background: rgba(0, 0, 0, 0.78); color: #fff; font-size: 1.35em; font-weight: 600; z-index: 10002; pointer-events: none; text-align: center; }',
        '.glu-yt-status.is-hidden { display: none; }',
        '.glu-yt-hud { position: absolute; left: 0; right: 0; bottom: 0; padding: 1.8em 2.2em 1.4em; background: -webkit-linear-gradient(top, rgba(0,0,0,0), rgba(0,0,0,0.88)); background: linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.88)); color: #fff; z-index: 10001; pointer-events: none; -webkit-transition: opacity 0.2s ease; transition: opacity 0.2s ease; }',
        '.glu-yt-hud.is-hidden { opacity: 0; }',
        '.glu-yt-hud.is-hidden .glu-yt-hud__controls, .glu-yt-hud.is-hidden .glu-yt-hud__bar-hit { pointer-events: none; }',
        '.glu-yt-hud__title { font-size: 1.45em; font-weight: 600; margin-bottom: 0.35em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
        '.glu-yt-hud__meta { font-size: 1.05em; opacity: 0.88; margin-bottom: 0.25em; display: -webkit-flex; display: flex; -webkit-justify-content: space-between; justify-content: space-between; }',
        '.glu-yt-hud__bar-hit { pointer-events: auto; padding: 0.7em 0; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; }',
        '.glu-yt-hud__bar { position: relative; height: 0.42em; background: rgba(255, 255, 255, 0.24); border-radius: 0.21em; overflow: hidden; }',
        '.glu-yt-hud__buf { position: absolute; left: 0; top: 0; bottom: 0; width: 0%; background: rgba(255, 255, 255, 0.42); }',
        '.glu-yt-hud__pos { position: absolute; left: 0; top: 0; bottom: 0; width: 0%; background: #ff4d4f; }',
        '.glu-yt-hud__controls { pointer-events: auto; display: -webkit-flex; display: flex; -webkit-align-items: center; align-items: center; -webkit-justify-content: center; justify-content: center; -webkit-flex-wrap: wrap; flex-wrap: wrap; gap: 0.65em; margin-top: 0.45em; }',
        '.glu-yt-ctrl-btn { min-height: 2.8em; padding: 0.45em 1em; border-radius: 0.55em; border: 1px solid rgba(255, 255, 255, 0.2); background: rgba(255, 255, 255, 0.14); color: #fff; font-size: 1.05em; font-weight: 600; line-height: 1.2; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-transition: background 0.15s ease, border-color 0.15s ease; transition: background 0.15s ease, border-color 0.15s ease; }',
        '.glu-yt-ctrl-btn:hover, .glu-yt-ctrl-btn:active { background: rgba(255, 255, 255, 0.3); }',
        '.glu-yt-ctrl-btn--play { min-width: 3.4em; background: rgba(255, 255, 255, 0.24); }',
        '.glu-yt-ctrl-btn--cc.is-active { background: rgba(255, 77, 79, 0.88); border-color: rgba(255, 255, 255, 0.45); color: #fff; }',
        '.glu-yt-ctrl-btn--stop { background: rgba(255, 77, 79, 0.28); border-color: rgba(255, 77, 79, 0.55); }',
        '.glu-yt-close { position: absolute; top: 1.1em; left: 1.3em; width: 2.8em; height: 2.8em; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.25); background: rgba(0, 0, 0, 0.62); color: #fff; font-size: 1.25em; font-weight: 700; line-height: 1; display: -webkit-flex; display: flex; -webkit-align-items: center; align-items: center; -webkit-justify-content: center; justify-content: center; z-index: 10003; pointer-events: auto; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-transition: opacity 0.2s ease, background 0.15s ease; transition: opacity 0.2s ease, background 0.15s ease; }',
        '.glu-yt-close:hover, .glu-yt-close:active { background: rgba(255, 77, 79, 0.8); }',
        '.glu-yt-close.is-hidden { opacity: 0; pointer-events: none; }',
        '.glu-yt-center-btn { position: absolute; top: 50%; left: 50%; -webkit-transform: translate(-50%, -50%); transform: translate(-50%, -50%); width: 4.4em; height: 4.4em; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.35); background: rgba(0, 0, 0, 0.6); color: #fff; font-size: 1.2em; font-weight: 700; line-height: 1; display: -webkit-flex; display: flex; -webkit-align-items: center; align-items: center; -webkit-justify-content: center; justify-content: center; z-index: 10003; pointer-events: auto; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-transition: opacity 0.2s ease, background 0.15s ease; transition: opacity 0.2s ease, background 0.15s ease; }',
        '.glu-yt-center-btn:hover, .glu-yt-center-btn:active { background: rgba(0, 0, 0, 0.82); }',
        '.glu-yt-center-btn.is-hidden { opacity: 0; pointer-events: none; }',
        '@media screen and (max-width: 768px), (orientation: portrait) { .glu-watch__player { padding-top: 0; height: 58vh; min-height: 26em; } .glu-yt-hud { padding: 1.4em 1.2em 1.1em; } .glu-yt-ctrl-btn { min-height: 2.7em; padding: 0.4em 0.78em; font-size: 0.96em; } }',
        '@media screen and (max-width: 480px) { .items-line .card--glutv { width: 18em; } }'
    ].join('\n');

    // Полная 4-язычная локализация (ru, uk, be, en)
    var LANG = {
        glu_title: { ru: 'Glu.tv AI', uk: 'Glu.tv AI', be: 'Glu.tv AI', en: 'Glu.tv AI' },
        glu_search: { ru: 'Поиск', uk: 'Пошук', be: 'Пошук', en: 'Search' },
        glu_search_hint: { ru: 'Поиск ИИ-фильмов на Glu.tv', uk: 'Пошук ШІ-фільмів на Glu.tv', be: 'Пошук ШІ-фільмаў на Glu.tv', en: 'Search AI films on Glu.tv' },
        glu_search_empty: { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', be: 'Нічога не знойдзена', en: 'Nothing found' },
        glu_back: { ru: 'Назад', uk: 'Назад', be: 'Назад', en: 'Back' },
        glu_recent: { ru: 'Недавно просмотренное', uk: 'Нещодавно переглянуте', be: 'Нядаўна прагледзенае', en: 'Recently Watched' },
        glu_audio_btn: { ru: 'Озвучка: ', uk: 'Озвучка: ', be: 'Агучка: ', en: 'Audio Track: ' },
        glu_audio_in_gear: { ru: 'Озвучки: ', uk: 'Озвучки: ', be: 'Агучкі: ', en: 'Audio tracks: ' },
        glu_audio_gear_suffix: { ru: ' (в ⚙ плеера)', uk: ' (у ⚙ плеєра)', be: ' (у ⚙ плэера)', en: ' (in ⚙ player)' },
        glu_audio_hint: { ru: 'Для смены озвучки нажмите ⚙ → Звуковая дорожка внутри плеера', uk: 'Для зміни озвучки натисніть ⚙ → Звукова доріжка всередині плеєра', be: 'Для змены агучкі націсніце ⚙ → Гукавая дарожка ўнутры плэера', en: 'To switch dubbing, click ⚙ → Audio track inside the player' },
        glu_audio_orig: { ru: 'Оригинал (1 дорожка)', uk: 'Оригінал (1 доріжка)', be: 'Арыгінал (1 дарожка)', en: 'Original (1 track)' },
        glu_audio_pick: { ru: 'Доступные озвучки', uk: 'Доступні озвучки', be: 'Даступныя агучкі', en: 'Available Audio Tracks' },
        glu_audio_inplayer: { ru: 'Переключите в ⚙ → Звуковая дорожка внутри плеера', uk: 'Перемкніть у ⚙ → Звукова доріжка всередині плеєра', be: 'Пераключыце ў ⚙ → Гукавая дарожка ўнутры плэера', en: 'Switch in ⚙ → Audio track inside player' },
        glu_g_new: { ru: 'Новинки ИИ-кино', uk: 'Новинки ШІ-кіно', be: 'Навінкі ШІ-кіно', en: 'New AI Films' },
        glu_g_full: { ru: 'Полные ИИ-фильмы', uk: 'Повні ШІ-фільми', be: 'Поўныя ШІ-фільмы', en: 'Full AI Movies' },
        glu_g_fest: { ru: 'Фестивальное ИИ-кино', uk: 'Фестивальне ШІ-кіно', be: 'Фестывальнае ШІ-кіно', en: 'Festival Films' },
        glu_g_drama: { ru: 'Драма', uk: 'Драма', be: 'Драма', en: 'Drama' },
        glu_g_scifi: { ru: 'Фантастика', uk: 'Фантастика', be: 'Фантастыка', en: 'Sci-Fi' },
        glu_g_action: { ru: 'Экшен', uk: 'Екшн', be: 'Экшн', en: 'Action' },
        glu_g_romance: { ru: 'Мелодрама', uk: 'Мелодрама', be: 'Меладрама', en: 'Romance' },
        glu_g_anim: { ru: 'Анимация (визуал)', uk: 'Анімація (візуал)', be: 'Анімацыя (візуал)', en: 'Animation' },
        glu_g_asmr: { ru: 'ASMR (без слов)', uk: 'ASMR (без слів)', be: 'ASMR (без слоў)', en: 'ASMR (No Dialogue)' },
        glu_g_fantasy: { ru: 'Фэнтези', uk: 'Фентезі', be: 'Фэнтэзі', en: 'Fantasy' },
        glu_g_horror: { ru: 'Ужасы', uk: 'Жахи', be: 'Жахі', en: 'Horror' },
        glu_g_comedy: { ru: 'Комедия', uk: 'Комедія', be: 'Камедыя', en: 'Comedy' },
        glu_g_doc: { ru: 'Документальное', uk: 'Документальне', be: 'Дакументальнае', en: 'Documentary' },
        glu_g_pov: { ru: 'POV-видео', uk: 'POV-відео', be: 'POV-відэа', en: 'POV' },
        glu_g_music: { ru: 'Музыкальные клипы', uk: 'Музичні кліпи', be: 'Музычныя кліпы', en: 'Music Videos' },
        glu_g_hist: { ru: 'Исторические', uk: 'Історичні', be: 'Гістарычныя', en: 'Historical' },
        glu_g_disaster: { ru: 'Катастрофы', uk: 'Катастрофи', be: 'Катастрофы', en: 'Disaster' },
        glu_g_sports: { ru: 'Спорт', uk: 'Спорт', be: 'Спорт', en: 'Sports' },
        glu_g_ads: { ru: 'ИИ-реклама', uk: 'ШІ-реклама', be: 'ШІ-рэклама', en: 'AI Ads' },
        glu_g_shorts: { ru: 'Короткометражки', uk: 'Короткометражки', be: 'Кароткаметражкі', en: 'Shorts' },
        glu_g_all: { ru: 'Все фильмы Glu.tv', uk: 'Усі фільми Glu.tv', be: 'Усе фільмы Glu.tv', en: 'All Glu.tv Films' },
        glu_prebuf_name: { ru: 'Предбуферизация старта', uk: 'Передбуферизація старту', be: 'Перадбуферызацыя старту', en: 'Start Pre-buffer' },
        glu_prebuf_descr: { ru: 'Сколько секунд накопить перед стартом воспроизведения во встроенном оверлее YouTube', uk: 'Скільки секунд накопичити перед стартом відтворення у вбудованому оверлеї YouTube', be: 'Колькі секунд назапасіць перад стартам прайгравання ва ўбудаваным оверлеі YouTube', en: 'Seconds to buffer ahead before playback starts in clean YouTube overlay' },
        glu_prebuf_0: { ru: 'Выкл (0 сек)', uk: 'Вимк (0 сек)', be: 'Выкл (0 сек)', en: 'Off (0s)' },
        glu_prebuf_5: { ru: '5 сек', uk: '5 сек', be: '5 сек', en: '5s' },
        glu_prebuf_8: { ru: '8 сек', uk: '8 сек', be: '8 сек', en: '8s' },
        glu_ytdlp_name: { ru: 'Сервер yt-dlp (для внешнего плеера)', uk: 'Сервер yt-dlp (для зовнішнього плеєра)', be: 'Сервер yt-dlp (для знешняга плэера)', en: 'yt-dlp Server (for External Player)' },
        glu_ytdlp_descr: { ru: 'Опционально: URL (например http://192.168.1.x:8765), используется только если в Настройки → Плеер выбран внешний плеер', uk: 'Опціонально: URL (наприклад http://192.168.1.x:8765), використовується лише якщо у Налаштування → Плеєр обрано зовнішній плеєр', be: 'Апцыянальна: URL (напрыклад http://192.168.1.x:8765), выкарыстоўваецца толькі калі ў Налады → Плэер абраны знешні плэер', en: 'Optional URL (e.g. http://192.168.1.x:8765), used only when an external player is set in Settings → Player' },
        glu_proxy_name: { ru: 'CORS-прокси (для Web)', uk: 'CORS-проксі (для Web)', be: 'CORS-проксі (для Web)', en: 'CORS Proxy (Desktop Web)' },
        glu_proxy_descr: { ru: 'Используется в браузере; на Android TV запросы идут напрямую', uk: 'Використовується в браузері; на Android TV напряму', be: 'Выкарыстоўваецца ў браўзеры; на Android TV напрамую', en: 'Used on Desktop Web; Android TV connects directly' },
        glu_buffering: { ru: 'Буферизация...', uk: 'Буферизація...', be: 'Буферызацыя...', en: 'Buffering...' },
        glu_loading: { ru: 'Загрузка плеера...', uk: 'Завантаження плеєра...', be: 'Загрузка плэера...', en: 'Loading player...' },
        glu_sec: { ru: 'сек', uk: 'сек', be: 'сек', en: 's' },
        glu_cc_on: { ru: 'Субтитры', uk: 'Субтитри', be: 'Субтытры', en: 'CC' },
        glu_cc_off: { ru: 'Субтитры: выкл', uk: 'Субтитри: вимк', be: 'Субтытры: выкл', en: 'CC: off' },
        glu_paused: { ru: 'Пауза', uk: 'Пауза', be: 'Паўза', en: 'Paused' },
        glu_stop: { ru: 'Стоп', uk: 'Стоп', be: 'Стоп', en: 'Stop' },
        glu_close: { ru: 'Закрыть', uk: 'Закрити', be: 'Закрыць', en: 'Close' },
        glu_rewind_15: { ru: '⏪ -15с', uk: '⏪ -15с', be: '⏪ -15с', en: '⏪ -15s' },
        glu_forward_15: { ru: '+15с ⏩', uk: '+15с ⏩', be: '+15с ⏩', en: '+15s ⏩' },
        glu_yt_fallback: { ru: 'Оверлей YouTube недоступен — системный плеер', uk: 'Оверлей YouTube недоступний — системний плеєр', be: 'Оверлей YouTube недаступны — сістэмны плэер', en: 'YouTube overlay unavailable — falling back to native player' },
        glu_ytdlp_offline: { ru: 'Сервер yt-dlp недоступен — пробуем резервный запуск', uk: 'Сервер yt-dlp недоступний — пробуємо резервний запуск', be: 'Сервер yt-dlp недаступны — спрабуем рэзервовы запуск', en: 'yt-dlp server unreachable — trying fallback' }
    };

    var api_queue = [];
    var api_busy = false;
    var api_last_ts = 0;
    var genre_cache = {};
    var audio_map = {};
    var yt_tracks_cache = {};
    var card_modules = null;
    var yt_api_state = 'idle';
    var yt_api_cbs = [];
    var yt_api_timer = null;
    var yt_api_poll = null;
    var yt_overlay_seq = 0;
    var active_yt_overlay = null;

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

    function isSafeKey(k) {
        return typeof k === 'string' && k.length > 0 && k !== '__proto__' && k !== 'constructor' && k !== 'prototype';
    }

    function safeJsonParse(str, fallback) {
        try {
            return JSON.parse(str, function (k, v) {
                if (k === '__proto__' || k === 'constructor' || k === 'prototype') return undefined;
                return v;
            });
        } catch (e) {
            return fallback;
        }
    }

    function hostFromUrl(url) {
        var m = /^https?:\/\/([^\/?#]+)/i.exec(safeHttpUrl(url));
        if (!m) return '';
        var h = m[1].toLowerCase();
        var at = h.indexOf('@');
        if (at !== -1) h = h.substring(at + 1);
        if (h.charAt(0) === '[') {
            var closeBr = h.indexOf(']');
            return closeBr !== -1 ? h.substring(1, closeBr) : h.substring(1);
        }
        var colon = h.indexOf(':');
        if (colon !== -1) h = h.substring(0, colon);
        return h;
    }

    function isPrivateOrLocalHost(host) {
        var h = String(host == null ? '' : host).toLowerCase().replace(/^\s+|\s+$/g, '');
        if (!h) return true;
        if (h.charAt(0) === '[' && h.charAt(h.length - 1) === ']') {
            h = h.substring(1, h.length - 1);
        }
        h = h.replace(/\.+$/, '');
        if (!h) return true;
        if (h === 'localhost' || h === 'localhost.localdomain') return true;
        if (h.length > 6 && h.substring(h.length - 6) === '.local') return true;
        if (h.length > 9 && h.substring(h.length - 9) === '.internal') return true;
        if (h.length > 10 && h.substring(h.length - 10) === '.localhost') return true;
        if (h.indexOf(':') !== -1) {
            if (h === '::1' || h === '::' || h === '0:0:0:0:0:0:0:1' || h === '0:0:0:0:0:0:0:0') return true;
            if (/^f[cd][0-9a-f]{0,2}:/.test(h)) return true;
            if (/^fe[89ab][0-9a-f]{0,2}:/.test(h)) return true;
            if (h.indexOf('::ffff:') === 0) {
                var mapped = h.substring(7);
                if (mapped && isPrivateOrLocalHost(mapped)) return true;
            }
            return false;
        }
        if (/^0x[0-9a-f]+$/.test(h) || /^\d+$/.test(h)) return true;
        if (/^(?:0x[0-9a-f]+|\d+)(?:\.(?:0x[0-9a-f]+|\d+)){1,3}$/.test(h)) {
            var parts = h.split('.');
            var octets = [];
            var hasObfuscated = parts.length !== 4;
            for (var i = 0; i < parts.length; i++) {
                var p = parts[i];
                var v;
                if (p.indexOf('0x') === 0) {
                    hasObfuscated = true;
                    v = parseInt(p, 16);
                } else if (p.length > 1 && p.charAt(0) === '0') {
                    hasObfuscated = true;
                    v = parseInt(p, 8);
                } else {
                    v = parseInt(p, 10);
                }
                if (isNaN(v) || v < 0) return true;
                octets.push(v);
            }
            if (hasObfuscated) return true;
            var o0 = octets[0], o1 = octets[1], o2 = octets[2], o3 = octets[3];
            if (o0 > 255 || o1 > 255 || o2 > 255 || o3 > 255) return true;
            if (o0 === 0 || o0 === 10 || o0 === 127) return true;
            if (o0 === 169 && o1 === 254) return true;
            if (o0 === 172 && o1 >= 16 && o1 <= 31) return true;
            if (o0 === 192 && o1 === 168) return true;
        }
        return false;
    }

    function isAllowedHost(url) {
        var host = hostFromUrl(url);
        if (!host || isPrivateOrLocalHost(host)) return false;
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
            try { xhr.withCredentials = false; } catch (ewc) {}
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
                base = Lampa.Storage.get('glutv_audio_api', '') || DEFAULT_AUDIO_API;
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
            if (YT_ID_RE.test(ytIds[i]) && isSafeKey(ytIds[i]) && !Object.prototype.hasOwnProperty.call(audio_map, ytIds[i])) missing.push(ytIds[i]);
        }
        if (!missing.length) return callback();
        var batch = missing.slice(0, 8);
        xhrGet(audioBase + encodeURIComponent(batch.join(',')), function (err, txt) {
            if (!err && txt) {
                var j = safeJsonParse(txt, null);
                if (j && typeof j === 'object') {
                    for (var k in j) {
                        if (Object.prototype.hasOwnProperty.call(j, k) && isSafeKey(k)) audio_map[k] = j[k];
                    }
                }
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
            gluBadge: String(card.gluBadge || ''),
            gluBadgeType: String(card.gluBadgeType || '')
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
                if (cards[i] && cards[i].source === HISTORY_SOURCE) {
                    var ownId = String(cards[i].id);
                    if (isSafeKey(ownId)) ownIds[ownId] = true;
                }
            }
            var otherKeys = ['book', 'like', 'wath'];
            for (var k = 0; k < otherKeys.length; k++) {
                var arr = Array.isArray(fav[otherKeys[k]]) ? fav[otherKeys[k]] : [];
                for (i = 0; i < arr.length; i++) {
                    var keepId = String(arr[i]);
                    if (isSafeKey(keepId)) keepIds[keepId] = true;
                }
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
        if (window.Lampa && Lampa.Favorite && typeof Lampa.Favorite.add === 'function' && !Lampa.Favorite.add.__gluWrapped) {
            var prevAdd = Lampa.Favorite.add;
            var wrappedAdd = function (where, card) {
                if (card && card.source === HISTORY_SOURCE && (where === 'history' || where === 'viewed' || where === 'continued')) {
                    if (where === 'history') saveRecentCard(card);
                    return;
                }
                return prevAdd.apply(this, arguments);
            };
            wrappedAdd.__gluWrapped = true;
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
            if (!isSafeKey(ytId) || Object.prototype.hasOwnProperty.call(seen, ytId)) continue;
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
        var tracks = (isSafeKey(card.ytId) && Object.prototype.hasOwnProperty.call(audio_map, card.ytId)) ? audio_map[card.ytId] : null;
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
            var tracks = (isSafeKey(c.ytId) && Object.prototype.hasOwnProperty.call(audio_map, c.ytId)) ? audio_map[c.ytId] : null;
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
        if (isSafeKey(slug) && Object.prototype.hasOwnProperty.call(genre_cache, slug) && genre_cache[slug] && genre_cache[slug].length) {
            return callback(null, gluSortCards(genre_cache[slug].slice()));
        }
        var url = 'https://glu.tv/' + encodeURIComponent(slug) + '/';
        gluFetchHtml(url, function (err, html) {
            if (err || !html) return callback(err || new Error('empty html'), []);
            var cards = gluParseGenreHtml(html, slug);
            if (isSafeKey(slug)) genre_cache[slug] = cards;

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
                base = Lampa.Storage.get('glutv_gateway_api', '') || DEFAULT_GATEWAY_API;
            }
        } catch (e) {}
        return safeHttpUrl(base).replace(/\/+$/, '');
    }

    function getHlsApiBase() {
        var base = DEFAULT_HLS_API;
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                base = Lampa.Storage.get('glutv_hls_api', '') || DEFAULT_HLS_API;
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
            if (!isSafeKey(id) || Object.prototype.hasOwnProperty.call(seen, id)) continue;
            seen[id] = true;
            out.push({
                id: id,
                code: code === 'or' ? 'en' : code,
                name: (t && t.displayName) ? stripTags(t.displayName) : tr('glu_audio_orig', 'Оригинал'),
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
                    var parsed = (raw && typeof raw === 'object') ? raw : safeJsonParse(String(raw == null ? '' : raw), null);
                    if (parsed && typeof parsed === 'object') callback(null, parsed);
                    else callback(new Error('invalid json'), null);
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
            try { xhr.withCredentials = false; } catch (ewc) {}
            xhr.timeout = CASCADE_TIMEOUT;
            xhr.setRequestHeader('Content-Type', 'application/json');
        } catch (e4) { return finish(e4, null); }
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;
            if (xhr.status >= 200 && xhr.status < 300) {
                var parsed = safeJsonParse(xhr.responseText || '{}', null);
                if (parsed && typeof parsed === 'object') finish(null, parsed);
                else finish(new Error('invalid json'), null);
            } else finish(new Error('HTTP ' + xhr.status), null);
        };
        xhr.onerror = function () { finish(new Error('network'), null); };
        xhr.ontimeout = function () { finish(new Error('timeout'), null); };
        try { xhr.send(bodyStr); } catch (e5) { finish(e5, null); }
    }

    function fetchYtAudioTracks(ytId, prefLang, callback) {
        if (!YT_ID_RE.test(ytId || '')) return callback([]);
        if (isSafeKey(ytId) && Object.prototype.hasOwnProperty.call(yt_tracks_cache, ytId)) return callback(yt_tracks_cache[ytId]);
        var iosClient = { clientName: 'IOS', clientVersion: '20.10.4', deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.3.2.22D82', hl: prefLang || getLampaLang() };
        var iosMeta = { ua: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)', headerId: '5', version: '20.10.4' };
        ytPostInnertube(ytId, iosClient, '', function (err, json) {
            var tracks = (!err && json && json.streamingData) ? extractYtAudioTracks(json.streamingData, prefLang) : [];
            var cachedAudio = (isSafeKey(ytId) && Object.prototype.hasOwnProperty.call(audio_map, ytId)) ? audio_map[ytId] : null;
            if (!tracks.length && cachedAudio && cachedAudio.length) {
                for (var i = 0; i < cachedAudio.length; i++) {
                    var c = String(cachedAudio[i]).toLowerCase();
                    tracks.push({ id: c, code: c, name: c.toUpperCase(), auto: false });
                }
            }
            if (tracks.length && isSafeKey(ytId)) yt_tracks_cache[ytId] = tracks;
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
            if (!isSafeKey(aCode) || Object.prototype.hasOwnProperty.call(seenLang, aCode)) continue;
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
                    if (tracks.length && isSafeKey(ytId)) yt_tracks_cache[ytId] = tracks;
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
                    var j = safeJsonParse(txt, null);
                    var u = safeHttpUrl(j && (j.hls || j.url || (j.videoStreams && j.videoStreams[0] && j.videoStreams[0].url)));
                    if (u) return callback({ tier: 'B-Gateway', url: u, tracks: (isSafeKey(ytId) && Object.prototype.hasOwnProperty.call(yt_tracks_cache, ytId)) ? yt_tracks_cache[ytId] : [] });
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
                tracks: (isSafeKey(ytId) && Object.prototype.hasOwnProperty.call(yt_tracks_cache, ytId)) ? yt_tracks_cache[ytId] : []
            });
        }

        function tryLevelD(reason) {
            callback({ tier: 'D-Iframe', url: '', reason: reason, tracks: (isSafeKey(ytId) && Object.prototype.hasOwnProperty.call(yt_tracks_cache, ytId)) ? yt_tracks_cache[ytId] : [] });
        }

        tryLevelA();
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
        var v = String(p == null ? '' : p).toLowerCase().replace(/^\s+|\s+$/g, '');
        return v === '' || v === 'inner' || v === 'lampa' || v === 'ios';
    }

    function getYtDlpServer() {
        var raw = '';
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                raw = Lampa.Storage.get('glutv_ytdlp_server', '') || '';
            }
        } catch (e) {}
        return safeHttpUrl(raw).replace(/\/+$/, '');
    }

    function getSettingPrebuf() {
        var raw = '5';
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                raw = Lampa.Storage.get('glutv_prebuf', '5');
            }
        } catch (e) {}
        var n = parseInt(String(raw == null ? '5' : raw), 10);
        if (n === 0 || n === 5 || n === 8) return n;
        return 5;
    }

    function isAndroidPlatform() {
        try {
            if (window.Lampa && Lampa.Platform && typeof Lampa.Platform.is === 'function') {
                if (Lampa.Platform.is('android')) return true;
            }
        } catch (e) {}
        return /Android/i.test(navigator.userAgent || '');
    }

    function tryAndroidOpenYoutube(ytId) {
        if (!ytId || !YT_ID_RE.test(ytId)) return false;
        if (!isAndroidPlatform()) return false;
        var launch = '';
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                launch = String(Lampa.Storage.get('player_launch_trailers', '') || '').toLowerCase();
            }
        } catch (e) {}
        if (launch === 'youtube' && window.Android && typeof window.Android.openYoutube === 'function') {
            try {
                window.Android.openYoutube(ytId);
                return true;
            } catch (e2) {}
        }
        return false;
    }

    function getCurrentControllerName() {
        try {
            if (window.Lampa && Lampa.Controller && typeof Lampa.Controller.enabled === 'function') {
                var en = Lampa.Controller.enabled();
                if (en && en.name) return String(en.name);
            }
        } catch (e) {}
        return 'content';
    }

    function formatTime(sec) {
        var s = Math.max(0, Math.floor(sec || 0));
        var h = Math.floor(s / 3600);
        var m = Math.floor((s % 3600) / 60);
        var r = s % 60;
        var ms = (m < 10 ? '0' : '') + m;
        var rs = (r < 10 ? '0' : '') + r;
        if (h > 0) return h + ':' + ms + ':' + rs;
        return ms + ':' + rs;
    }

    function safeCallPlayerNum(player, method) {
        try {
            if (player && typeof player[method] === 'function') {
                var v = player[method]();
                return (typeof v === 'number' && !isNaN(v)) ? v : 0;
            }
        } catch (e) {}
        return 0;
    }

    function flushYtApiCbs(err) {
        if (yt_api_timer) {
            clearTimeout(yt_api_timer);
            yt_api_timer = null;
        }
        if (yt_api_poll) {
            clearInterval(yt_api_poll);
            yt_api_poll = null;
        }
        var cbs = yt_api_cbs.slice();
        yt_api_cbs = [];
        for (var i = 0; i < cbs.length; i++) {
            try { cbs[i](err || null); } catch (e) {}
        }
    }

    function onGluYtApiReady() {
        if (window.YT && typeof window.YT.Player === 'function') {
            yt_api_state = 'ready';
            flushYtApiCbs(null);
        }
    }

    function loadYouTubeIframeApi(cb) {
        if (window.YT && typeof window.YT.Player === 'function') {
            yt_api_state = 'ready';
            cb(null);
            return;
        }
        if (yt_api_state === 'ready') {
            yt_api_state = 'idle';
        }
        yt_api_cbs.push(cb);
        if (yt_api_state === 'loading') return;

        yt_api_state = 'loading';
        var prevReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = function () {
            if (typeof prevReady === 'function' && prevReady !== onGluYtApiReady) {
                try { prevReady(); } catch (e) {}
            }
            onGluYtApiReady();
        };

        yt_api_poll = setInterval(function () {
            if (window.YT && typeof window.YT.Player === 'function') {
                onGluYtApiReady();
            }
        }, 200);

        yt_api_timer = setTimeout(function () {
            if (yt_api_state === 'loading') {
                yt_api_state = 'idle';
                flushYtApiCbs(new Error('YouTube IFrame API timeout'));
            }
        }, 8000);

        var exists = false;
        try {
            var scripts = document.getElementsByTagName('script');
            for (var i = 0; i < scripts.length; i++) {
                var src = scripts[i].getAttribute('src') || '';
                if (src.indexOf('youtube.com/iframe_api') !== -1) {
                    exists = true;
                    break;
                }
            }
        } catch (es) {}

        if (!exists) {
            try {
                var tag = document.createElement('script');
                tag.src = 'https://www.youtube.com/iframe_api';
                tag.async = true;
                try { tag.referrerPolicy = 'no-referrer'; } catch (erp) {}
                try { tag.setAttribute('referrerpolicy', 'no-referrer'); } catch (erpa) {}
                var head = document.head || document.getElementsByTagName('head')[0] || document.documentElement;
                head.appendChild(tag);
            } catch (ei) {
                yt_api_state = 'idle';
                flushYtApiCbs(ei);
            }
        }
    }

    function applyCaptions(player, lang, enable) {
        if (!player) return;
        try {
            if (enable === false) {
                if (typeof player.unloadModule === 'function') {
                    try { player.unloadModule('captions'); } catch (eu) {}
                }
                if (typeof player.setOption === 'function') {
                    try { player.setOption('captions', 'track', {}); } catch (eo) {}
                }
                return;
            }
            if (typeof player.loadModule === 'function') player.loadModule('captions');
            if (typeof player.setOption === 'function') {
                player.setOption('captions', 'track', { languageCode: lang || getLampaLang() });
            }
        } catch (e) {}
    }

    function requestSessionWakeLock(session) {
        if (!session || session.destroyed || session.wakeLock) return;
        try {
            if (typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
                var req = navigator.wakeLock.request('screen');
                if (req && typeof req.then === 'function') {
                    req.then(function (sentinel) {
                        if (!sentinel) return;
                        if (session.destroyed) {
                            try { if (typeof sentinel.release === 'function') sentinel.release(); } catch (er1) {}
                            return;
                        }
                        session.wakeLock = sentinel;
                        try {
                            if (typeof sentinel.addEventListener === 'function') {
                                sentinel.addEventListener('release', function () {
                                    if (session.wakeLock === sentinel) session.wakeLock = null;
                                });
                            }
                        } catch (er2) {}
                    }, function () {});
                }
            }
        } catch (e) {}
    }

    function releaseWakeLockOnly(session) {
        if (!session || !session.wakeLock) return;
        var wl = session.wakeLock;
        session.wakeLock = null;
        try {
            if (typeof wl.release === 'function') wl.release();
        } catch (e) {}
    }

    function acquirePlaybackKeepAlive(session) {
        if (!session || session.destroyed) return;
        try {
            if (typeof window !== 'undefined' && window.Lampa && Lampa.Screensaver) {
                if (!session.screensaverDisabled) {
                    session.prevScreensaverEnabled = !!Lampa.Screensaver.enabled;
                    session.screensaverDisabled = true;
                }
                if (typeof Lampa.Screensaver.stop === 'function') Lampa.Screensaver.stop();
                if (typeof Lampa.Screensaver.disable === 'function') Lampa.Screensaver.disable();
                if (typeof Lampa.Screensaver.resetTimer === 'function') Lampa.Screensaver.resetTimer();
            }
        } catch (es) {}

        if (!session.keepAliveTimer) {
            session.keepAliveTimer = setInterval(function () {
                if (session.destroyed) return;
                try {
                    if (typeof window !== 'undefined' && window.Lampa && Lampa.Screensaver) {
                        if (typeof Lampa.Screensaver.stop === 'function') Lampa.Screensaver.stop();
                        if (typeof Lampa.Screensaver.disable === 'function') Lampa.Screensaver.disable();
                        if (typeof Lampa.Screensaver.resetTimer === 'function') Lampa.Screensaver.resetTimer();
                    }
                } catch (ek) {}
            }, 25000);
        }

        if (!session.visibilityHandler && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
            session.visibilityHandler = function () {
                if (!document.hidden && !session.destroyed && (session.state === 1 || session.state === 3)) {
                    requestSessionWakeLock(session);
                }
            };
            try { document.addEventListener('visibilitychange', session.visibilityHandler, false); } catch (ev) {}
        }

        requestSessionWakeLock(session);
    }

    function releasePlaybackKeepAlive(session) {
        if (!session) return;
        if (session.keepAliveTimer) {
            clearInterval(session.keepAliveTimer);
            session.keepAliveTimer = null;
        }
        if (session.visibilityHandler && typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
            try { document.removeEventListener('visibilitychange', session.visibilityHandler, false); } catch (ev) {}
            session.visibilityHandler = null;
        }
        releaseWakeLockOnly(session);
        if (session.screensaverDisabled) {
            session.screensaverDisabled = false;
            try {
                if (typeof window !== 'undefined' && window.Lampa && Lampa.Screensaver) {
                    if (session.prevScreensaverEnabled && typeof Lampa.Screensaver.enable === 'function') {
                        Lampa.Screensaver.enable();
                    }
                    if (typeof Lampa.Screensaver.resetTimer === 'function') {
                        Lampa.Screensaver.resetTimer();
                    }
                }
            } catch (er) {}
        }
    }

    var buffer_shield_overlay_active = false;
    var buffer_shield_native_active = false;
    var buffer_shield_launching = false;
    var buffer_shield_token = 0;
    var buffer_shield_wrapped_video = null;
    var buffer_shield_last_blocked_ts = 0;
    var buffer_shield_listeners_bound = false;
    var BUFFER_PLUGIN_KEY_RE = /^(?:advanced_)?buffer_control_enabled$|^[a-z0-9_]*buffer[a-z0-9_]*(?:control|plugin|fill|boost)[a-z0-9_]*enabled$/i;

    function isBufferShieldActive() {
        return !!(buffer_shield_overlay_active || buffer_shield_native_active || buffer_shield_launching);
    }

    function shieldDefineHiddenFlag(obj, prop) {
        if (!obj || typeof obj !== 'object') return;
        try {
            Object.defineProperty(obj, prop, {
                value: true,
                enumerable: false,
                writable: true,
                configurable: true
            });
        } catch (e) {
            try { obj[prop] = true; } catch (e2) {}
        }
    }

    function markShieldedPlayData(item) {
        if (!item || typeof item !== 'object') return item;
        shieldDefineHiddenFlag(item, '__advancedBufferLiveLike');
        shieldDefineHiddenFlag(item, '_glutv_shield');
        if (Array.isArray(item.playlist)) {
            for (var i = 0; i < item.playlist.length; i++) {
                var el = item.playlist[i];
                if (el && typeof el === 'object') {
                    shieldDefineHiddenFlag(el, '__advancedBufferLiveLike');
                    shieldDefineHiddenFlag(el, '_glutv_shield');
                }
            }
        }
        return item;
    }

    function shieldFindDescriptor(obj, prop) {
        var cur = obj;
        var depth = 0;
        while (cur && depth < 12) {
            var d = null;
            try { d = Object.getOwnPropertyDescriptor(cur, prop); } catch (e) {}
            if (d) return { owner: cur, desc: d, own: (cur === obj) };
            try { cur = Object.getPrototypeOf(cur); } catch (e2) { break; }
            depth++;
        }
        return null;
    }

    function shieldUnwrapVideoCurrentTime(v) {
        if (!v || !v.__glutv_shield_wrapped) return;
        try {
            if (v.__glutv_shield_origOwnDesc) {
                Object.defineProperty(v, 'currentTime', v.__glutv_shield_origOwnDesc);
            } else {
                delete v.currentTime;
            }
        } catch (e) {}
        try {
            delete v.__glutv_shield_wrapped;
            delete v.__glutv_shield_origOwnDesc;
        } catch (e2) {
            v.__glutv_shield_wrapped = false;
            v.__glutv_shield_origOwnDesc = null;
        }
    }

    function shieldWrapVideoCurrentTime(v) {
        if (!v || typeof v !== 'object' || v.__glutv_shield_wrapped) return false;
        var found = shieldFindDescriptor(v, 'currentTime');
        if (!found || !found.desc || typeof found.desc.set !== 'function' || found.desc.configurable === false) {
            return false;
        }
        var origSet = found.desc.set;
        var origGet = found.desc.get;
        var origOwnDesc = found.own ? found.desc : null;

        var wrapper = {
            configurable: true,
            enumerable: !!found.desc.enumerable,
            get: origGet ? function () { return origGet.call(this); } : undefined,
            set: function (newTime) {
                try {
                    if (isBufferShieldActive() && buffer_shield_native_active) {
                        if (this && this.rewind === true) {
                            buffer_shield_last_blocked_ts = Date.now();
                            return;
                        }
                        var cur = origGet ? Number(origGet.call(this)) : Number(this && this._currentTime);
                        var target = Number(newTime);
                        if (this && !this.paused && isFinite(cur) && isFinite(target)) {
                            var delta = Math.abs(target - cur);
                            if (delta > 0.04 && delta < 1.8) {
                                buffer_shield_last_blocked_ts = Date.now();
                                return;
                            }
                        }
                    }
                } catch (eg) {}
                return origSet.call(this, newTime);
            }
        };

        try {
            if (buffer_shield_wrapped_video && buffer_shield_wrapped_video !== v) {
                shieldUnwrapVideoCurrentTime(buffer_shield_wrapped_video);
            }
            Object.defineProperty(v, 'currentTime', wrapper);
            v.__glutv_shield_wrapped = true;
            v.__glutv_shield_origOwnDesc = origOwnDesc;
            buffer_shield_wrapped_video = v;
            return true;
        } catch (ew) {
            return false;
        }
    }

    function shieldTryWrapActiveVideo(expectedToken, retries) {
        if (expectedToken !== buffer_shield_token || !buffer_shield_native_active) return;
        var v = null;
        try {
            if (window.Lampa && Lampa.PlayerVideo && typeof Lampa.PlayerVideo.video === 'function') {
                v = Lampa.PlayerVideo.video();
            }
        } catch (e) {}
        if (v && shieldWrapVideoCurrentTime(v)) return;
        if (retries > 0) {
            setTimeout(function () {
                shieldTryWrapActiveVideo(expectedToken, retries - 1);
            }, 250);
        }
    }

    function closeStrayLampaPlayerForOverlay() {
        try {
            if (window.Lampa && Lampa.Player && typeof Lampa.Player.opened === 'function' && Lampa.Player.opened()) {
                buffer_shield_token++;
                shieldUnwrapVideoCurrentTime(buffer_shield_wrapped_video);
                buffer_shield_wrapped_video = null;
                buffer_shield_native_active = false;
                buffer_shield_launching = false;
                if (typeof Lampa.Player.close === 'function') Lampa.Player.close();
            }
        } catch (e) {}
    }

    function launchShieldedLampaPlayer(item) {
        installBufferPluginShield();
        markShieldedPlayData(item);
        var tok = ++buffer_shield_token;
        buffer_shield_launching = true;
        buffer_shield_native_active = true;
        buffer_shield_last_blocked_ts = 0;
        try {
            Lampa.Player.play(item);
            buffer_shield_launching = false;
            shieldTryWrapActiveVideo(tok, 8);
        } catch (e) {
            buffer_shield_launching = false;
            if (tok === buffer_shield_token) buffer_shield_native_active = false;
            throw e;
        }
    }

    function installBufferPluginShield() {
        if (window.Lampa && Lampa.Storage && typeof Lampa.Storage.get === 'function' && !Lampa.Storage.get.__glutvBufferShieldWrapped) {
            var prevGet = Lampa.Storage.get;
            var wrappedGet = function (key) {
                var res = prevGet.apply(this, arguments);
                if (isBufferShieldActive() && typeof key === 'string' && !/^disable/i.test(key) && BUFFER_PLUGIN_KEY_RE.test(key)) {
                    return (typeof res === 'string') ? 'false' : false;
                }
                return res;
            };
            wrappedGet.__glutvBufferShieldWrapped = true;
            Lampa.Storage.get = wrappedGet;
        }

        if (!buffer_shield_listeners_bound && window.Lampa && Lampa.Player && Lampa.Player.listener && typeof Lampa.Player.listener.follow === 'function') {
            buffer_shield_listeners_bound = true;
            try {
                Lampa.Player.listener.follow('start', function (data) {
                    if (data && data._glutv_shield) {
                        buffer_shield_launching = false;
                        buffer_shield_native_active = true;
                    } else if (!buffer_shield_launching) {
                        buffer_shield_token++;
                        shieldUnwrapVideoCurrentTime(buffer_shield_wrapped_video);
                        buffer_shield_wrapped_video = null;
                        buffer_shield_native_active = false;
                        buffer_shield_last_blocked_ts = 0;
                    }
                });
                Lampa.Player.listener.follow('ready', function (data) {
                    if ((data && data._glutv_shield) || buffer_shield_native_active) {
                        buffer_shield_launching = false;
                        shieldTryWrapActiveVideo(buffer_shield_token, 8);
                    }
                });
                Lampa.Player.listener.follow('destroy', function () {
                    if (buffer_shield_launching) return;
                    buffer_shield_token++;
                    shieldUnwrapVideoCurrentTime(buffer_shield_wrapped_video);
                    buffer_shield_wrapped_video = null;
                    buffer_shield_native_active = false;
                    buffer_shield_last_blocked_ts = 0;
                });
            } catch (el) {}
        }
    }

    function closeCleanYtOverlay(restoreController) {
        var session = active_yt_overlay;
        if (!session) {
            buffer_shield_overlay_active = false;
            return;
        }
        active_yt_overlay = null;
        buffer_shield_overlay_active = false;
        session.destroyed = true;
        releasePlaybackKeepAlive(session);

        if (session.prebufTimer) {
            clearInterval(session.prebufTimer);
            session.prebufTimer = null;
        }
        if (session.hudTimer) {
            clearTimeout(session.hudTimer);
            session.hudTimer = null;
        }
        if (session.progressTimer) {
            clearInterval(session.progressTimer);
            session.progressTimer = null;
        }
        if (session.resizeHandler) {
            try { window.removeEventListener('resize', session.resizeHandler); } catch (er) {}
            session.resizeHandler = null;
        }
        if (session.player) {
            try {
                if (typeof session.player.destroy === 'function') session.player.destroy();
            } catch (ep) {}
            session.player = null;
        }
        if (session.overlay && session.overlay.parentNode) {
            try { session.overlay.parentNode.removeChild(session.overlay); } catch (ed) {}
        }
        session.overlay = null;

        if (restoreController) {
            try {
                if (window.Lampa && Lampa.Controller && typeof Lampa.Controller.toggle === 'function') {
                    Lampa.Controller.toggle(session.prevController || 'content');
                }
            } catch (ec) {}
        }
    }

    function normalizeCleanPlaylist(video, list) {
        var out = [];
        var seen = {};
        var src = (list && list.length) ? list : [video];
        var chosenId = String(video.ytId);
        var chosenIdx = -1;
        for (var i = 0; i < src.length && out.length < 50; i++) {
            var item = src[i];
            if (!item || !item.ytId || !YT_ID_RE.test(item.ytId)) continue;
            var id = String(item.ytId);
            if (!isSafeKey(id) || Object.prototype.hasOwnProperty.call(seen, id)) continue;
            seen[id] = true;
            if (id === chosenId) chosenIdx = out.length;
            out.push({
                id: id,
                ytId: id,
                title: stripTags(item.title || item.name || MENU_TITLE) || MENU_TITLE,
                name: stripTags(item.title || item.name || MENU_TITLE) || MENU_TITLE,
                slug: String(item.slug || ''),
                genre: String(item.genre || ''),
                img: safeHttpUrl(item.img || item.poster || ('https://i.ytimg.com/vi/' + id + '/hqdefault.jpg')),
                poster: safeHttpUrl(item.poster || item.img || ('https://i.ytimg.com/vi/' + id + '/hqdefault.jpg')),
                background: safeHttpUrl(item.background || item.poster || ('https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'))
            });
        }
        if (chosenIdx === -1) {
            out.unshift({
                id: chosenId,
                ytId: chosenId,
                title: stripTags(video.title || video.name || MENU_TITLE) || MENU_TITLE,
                name: stripTags(video.title || video.name || MENU_TITLE) || MENU_TITLE,
                slug: String(video.slug || ''),
                genre: String(video.genre || ''),
                img: safeHttpUrl(video.img || video.poster || ('https://i.ytimg.com/vi/' + chosenId + '/hqdefault.jpg')),
                poster: safeHttpUrl(video.poster || video.img || ('https://i.ytimg.com/vi/' + chosenId + '/hqdefault.jpg')),
                background: safeHttpUrl(video.background || video.poster || ('https://i.ytimg.com/vi/' + chosenId + '/hqdefault.jpg'))
            });
            chosenIdx = 0;
        }
        return { playlist: out, index: chosenIdx };
    }

    function addActiveListener(el, type, handler) {
        if (!el || typeof el.addEventListener !== 'function') return;
        try {
            el.addEventListener(type, handler, { passive: false });
        } catch (e) {
            try { el.addEventListener(type, handler, false); } catch (e2) {}
        }
    }

    function bindTap(el, fn) {
        if (!el || typeof fn !== 'function') return;
        var lastTouchTs = 0;
        addActiveListener(el, 'touchstart', function (e) {
            if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        });
        addActiveListener(el, 'touchend', function (e) {
            if (e && typeof e.preventDefault === 'function') e.preventDefault();
            if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
            lastTouchTs = Date.now();
            fn(e);
        });
        addActiveListener(el, 'click', function (e) {
            if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
            if (Date.now() - lastTouchTs < 450) return;
            fn(e);
        });
    }

    function openCleanYtPlayer(video, list) {
        if (!video || !video.ytId || !YT_ID_RE.test(video.ytId)) return;
        saveRecentCard(video);

        var prevCtrl = active_yt_overlay ? active_yt_overlay.prevController : getCurrentControllerName();
        closeCleanYtOverlay(false);
        closeStrayLampaPlayerForOverlay();
        installBufferPluginShield();
        buffer_shield_overlay_active = true;

        var plInfo = normalizeCleanPlaylist(video, list);
        var lang = getLampaLang();
        var prebufSec = getSettingPrebuf();
        var seq = ++yt_overlay_seq;
        var elId = 'glu-yt-player-' + seq;
        var title = stripTags(video.title || video.name || MENU_TITLE) || MENU_TITLE;

        var overlay = document.createElement('div');
        overlay.className = 'glu-yt-overlay';

        var frame = document.createElement('div');
        frame.className = 'glu-yt-frame';

        var mount = document.createElement('div');
        mount.id = elId;
        frame.appendChild(mount);
        overlay.appendChild(frame);

        var statusEl = document.createElement('div');
        statusEl.className = 'glu-yt-status';
        statusEl.textContent = tr('glu_loading', 'Загрузка плеера...');
        overlay.appendChild(statusEl);

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'glu-yt-close';
        closeBtn.setAttribute('aria-label', tr('glu_close', 'Закрыть'));
        closeBtn.textContent = '✕';
        overlay.appendChild(closeBtn);

        var centerBtn = document.createElement('button');
        centerBtn.type = 'button';
        centerBtn.className = 'glu-yt-center-btn';
        centerBtn.setAttribute('aria-label', 'Play / Pause');
        centerBtn.textContent = '▶';
        overlay.appendChild(centerBtn);

        var hudEl = document.createElement('div');
        hudEl.className = 'glu-yt-hud';

        var hudTitle = document.createElement('div');
        hudTitle.className = 'glu-yt-hud__title';
        hudTitle.textContent = title;
        hudEl.appendChild(hudTitle);

        var hudMeta = document.createElement('div');
        hudMeta.className = 'glu-yt-hud__meta';
        var metaLeft = document.createElement('span');
        metaLeft.textContent = '00:00 / 00:00';
        var metaRight = document.createElement('span');
        hudMeta.appendChild(metaLeft);
        hudMeta.appendChild(metaRight);
        hudEl.appendChild(hudMeta);

        var hudBarHit = document.createElement('div');
        hudBarHit.className = 'glu-yt-hud__bar-hit';
        var hudBar = document.createElement('div');
        hudBar.className = 'glu-yt-hud__bar';
        var hudBuf = document.createElement('div');
        hudBuf.className = 'glu-yt-hud__buf';
        var hudPos = document.createElement('div');
        hudPos.className = 'glu-yt-hud__pos';
        hudBar.appendChild(hudBuf);
        hudBar.appendChild(hudPos);
        hudBarHit.appendChild(hudBar);
        hudEl.appendChild(hudBarHit);

        var controlsRow = document.createElement('div');
        controlsRow.className = 'glu-yt-hud__controls';

        var rewBtn = document.createElement('button');
        rewBtn.type = 'button';
        rewBtn.className = 'glu-yt-ctrl-btn glu-yt-ctrl-btn--rew';
        rewBtn.textContent = tr('glu_rewind_15', '⏪ -15с');
        controlsRow.appendChild(rewBtn);

        var playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'glu-yt-ctrl-btn glu-yt-ctrl-btn--play';
        playBtn.textContent = '▶';
        controlsRow.appendChild(playBtn);

        var fwdBtn = document.createElement('button');
        fwdBtn.type = 'button';
        fwdBtn.className = 'glu-yt-ctrl-btn glu-yt-ctrl-btn--fwd';
        fwdBtn.textContent = tr('glu_forward_15', '+15с ⏩');
        controlsRow.appendChild(fwdBtn);

        var ccBtn = document.createElement('button');
        ccBtn.type = 'button';
        ccBtn.className = 'glu-yt-ctrl-btn glu-yt-ctrl-btn--cc is-active';
        ccBtn.textContent = 'CC';
        controlsRow.appendChild(ccBtn);

        var stopBtn = document.createElement('button');
        stopBtn.type = 'button';
        stopBtn.className = 'glu-yt-ctrl-btn glu-yt-ctrl-btn--stop';
        stopBtn.textContent = '■ ' + tr('glu_stop', 'Стоп');
        controlsRow.appendChild(stopBtn);

        hudEl.appendChild(controlsRow);
        overlay.appendChild(hudEl);

        var session = {
            seq: seq,
            overlay: overlay,
            frame: frame,
            mount: mount,
            player: null,
            video: plInfo.playlist[plInfo.index],
            playlist: plInfo.playlist,
            index: plInfo.index,
            lang: lang,
            ccEnabled: true,
            hudVisible: true,
            state: -1,
            prebufSec: prebufSec,
            prebufStarted: false,
            prebufRunning: false,
            prebufDone: false,
            prebufTimer: null,
            hudTimer: null,
            progressTimer: null,
            resizeHandler: null,
            prevScreensaverEnabled: false,
            screensaverDisabled: false,
            keepAliveTimer: null,
            wakeLock: null,
            visibilityHandler: null,
            prevController: prevCtrl || 'content',
            destroyed: false
        };
        active_yt_overlay = session;

        function applyCrop() {
            var iw = window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 1280;
            var ih = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 720;
            var w = iw * 2;
            var h = (ih + 600) * 2;
            frame.style.position = 'absolute';
            frame.style.top = '-300px';
            frame.style.left = '0';
            frame.style.width = w + 'px';
            frame.style.height = h + 'px';
            frame.style.webkitTransformOrigin = 'left top';
            frame.style.transformOrigin = 'left top';
            frame.style.webkitTransform = 'scale(0.5)';
            frame.style.transform = 'scale(0.5)';
            frame.style.pointerEvents = 'none';
            var curMount = document.getElementById(elId);
            if (curMount) {
                curMount.style.width = '100%';
                curMount.style.height = '100%';
                curMount.style.border = '0';
                curMount.style.pointerEvents = 'none';
            }
            var ifr = frame.querySelector('iframe');
            if (ifr) {
                ifr.style.width = '100%';
                ifr.style.height = '100%';
                ifr.style.border = '0';
                ifr.style.pointerEvents = 'none';
            }
        }

        function setStatus(text) {
            if (!statusEl) return;
            if (!text) {
                statusEl.className = 'glu-yt-status is-hidden';
                statusEl.textContent = '';
            } else {
                statusEl.className = 'glu-yt-status';
                statusEl.textContent = text;
            }
        }

        function updateBadgeText() {
            var parts = [];
            if (session.state === 2 && !session.prebufRunning) {
                parts.push(tr('glu_paused', 'Пауза'));
            }
            if (session.ccEnabled) {
                parts.push(tr('glu_cc_on', 'CC') + ': ' + String(session.lang || 'en').toUpperCase());
            } else {
                parts.push(tr('glu_cc_off', 'CC: off'));
            }
            if (session.playlist.length > 1) {
                parts.push((session.index + 1) + '/' + session.playlist.length);
            }
            metaRight.textContent = parts.join('  ·  ');
        }

        function syncControlsVisibility() {
            var pausedVisible = (session.state === 2 && !session.prebufRunning);
            var showChrome = session.hudVisible || pausedVisible;
            var showCenter = showChrome && !session.prebufRunning;
            hudEl.className = showChrome ? 'glu-yt-hud' : 'glu-yt-hud is-hidden';
            closeBtn.className = showChrome ? 'glu-yt-close' : 'glu-yt-close is-hidden';
            centerBtn.className = showCenter ? 'glu-yt-center-btn' : 'glu-yt-center-btn is-hidden';
        }

        function updateControlsState() {
            var icon = session.state === 1 ? '❚❚' : '▶';
            centerBtn.textContent = icon;
            playBtn.textContent = icon;
            ccBtn.className = 'glu-yt-ctrl-btn glu-yt-ctrl-btn--cc' + (session.ccEnabled ? ' is-active' : '');
            syncControlsVisibility();
        }

        function updateHud() {
            if (session.destroyed) return;
            var cur = safeCallPlayerNum(session.player, 'getCurrentTime');
            var dur = safeCallPlayerNum(session.player, 'getDuration');
            var frac = safeCallPlayerNum(session.player, 'getVideoLoadedFraction');
            if (frac < 0) frac = 0;
            if (frac > 1) frac = 1;
            metaLeft.textContent = formatTime(cur) + ' / ' + formatTime(dur);
            hudBuf.style.width = (frac * 100).toFixed(2) + '%';
            var pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;
            hudPos.style.width = pct.toFixed(2) + '%';
            updateBadgeText();
            updateControlsState();
        }

        function clearHudTimer() {
            if (session.hudTimer) {
                clearTimeout(session.hudTimer);
                session.hudTimer = null;
            }
        }

        function scheduleHudHide() {
            clearHudTimer();
            if (session.state !== 1 || session.prebufRunning) return;
            session.hudTimer = setTimeout(function () {
                if (session.destroyed) return;
                if (session.state === 1 && !session.prebufRunning) {
                    session.hudVisible = false;
                    syncControlsVisibility();
                }
            }, 4000);
        }

        function showHud(autoHide) {
            session.hudVisible = true;
            updateHud();
            if (autoHide) scheduleHudHide();
            else clearHudTimer();
        }

        function hideHud() {
            clearHudTimer();
            session.hudVisible = false;
            syncControlsVisibility();
        }

        function startPrebuf() {
            if (session.destroyed || session.prebufStarted || session.prebufDone || session.prebufSec <= 0) return;
            session.prebufStarted = true;
            session.prebufRunning = true;
            syncControlsVisibility();
            try {
                if (session.player && typeof session.player.pauseVideo === 'function') {
                    session.player.pauseVideo();
                }
            } catch (e) {}

            var startTs = Date.now();
            setStatus(tr('glu_buffering', 'Буферизация...') + ' 0.0 / ' + session.prebufSec + ' ' + tr('glu_sec', 'сек'));

            session.prebufTimer = setInterval(function () {
                if (session.destroyed) {
                    clearInterval(session.prebufTimer);
                    session.prebufTimer = null;
                    return;
                }
                var dur = safeCallPlayerNum(session.player, 'getDuration');
                var cur = safeCallPlayerNum(session.player, 'getCurrentTime');
                var frac = safeCallPlayerNum(session.player, 'getVideoLoadedFraction');
                var ahead = Math.max(0, (frac * dur) - cur);
                var elapsed = Date.now() - startTs;
                var shown = Math.min(session.prebufSec, ahead);
                setStatus(tr('glu_buffering', 'Буферизация...') + ' ' + shown.toFixed(1) + ' / ' + session.prebufSec + ' ' + tr('glu_sec', 'сек'));

                if (ahead >= session.prebufSec || elapsed >= 6000 || (dur === 0 && elapsed >= 1000)) {
                    clearInterval(session.prebufTimer);
                    session.prebufTimer = null;
                    session.prebufRunning = false;
                    session.prebufDone = true;
                    setStatus('');
                    try {
                        if (session.player && typeof session.player.playVideo === 'function') {
                            session.player.playVideo();
                        }
                    } catch (ep) {}
                    showHud(true);
                }
            }, 250);
        }

        function fallbackToNative(reasonText) {
            if (session.destroyed) return;
            var fv = session.video;
            var fl = session.playlist;
            closeCleanYtOverlay(false);
            play_lock_until = 0;
            if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                Lampa.Noty.show(reasonText || tr('glu_yt_fallback', 'Оверлей YouTube недоступен — системный плеер'));
            }
            playYoutubeNative(fv, fl);
        }

        function togglePlayPause() {
            if (!session.player || session.destroyed) return;
            if (session.prebufRunning) return;
            if (session.state === 1) {
                try { session.player.pauseVideo(); } catch (e) {}
                showHud(false);
            } else {
                try { session.player.playVideo(); } catch (e2) {}
                showHud(true);
            }
        }

        function seekDelta(delta) {
            if (!session.player || session.destroyed) return;
            var dur = safeCallPlayerNum(session.player, 'getDuration');
            var cur = safeCallPlayerNum(session.player, 'getCurrentTime');
            var next = cur + delta;
            if (next < 0) next = 0;
            if (dur > 0 && next > dur) next = dur;
            try {
                if (typeof session.player.seekTo === 'function') {
                    session.player.seekTo(next, true);
                }
            } catch (e) {}
            showHud(true);
        }

        function registerController() {
            if (!window.Lampa || !Lampa.Controller) return;
            try {
                Lampa.Controller.add('glutv_player', {
                    toggle: function () {},
                    enter: function () { togglePlayPause(); },
                    left: function () { seekDelta(-15); },
                    right: function () { seekDelta(15); },
                    up: function () {
                        if (session.hudVisible) hideHud();
                        else showHud(session.state === 1);
                    },
                    down: function () {
                        session.ccEnabled = !session.ccEnabled;
                        applyCaptions(session.player, session.lang, session.ccEnabled);
                        showHud(true);
                    },
                    back: function () { closeCleanYtOverlay(true); },
                    stop: function () { closeCleanYtOverlay(true); },
                    play: function () {
                        if (session.player && !session.prebufRunning) {
                            try { session.player.playVideo(); } catch (e) {}
                            showHud(true);
                        }
                    },
                    pause: function () {
                        if (session.player && !session.prebufRunning) {
                            try { session.player.pauseVideo(); } catch (e) {}
                            showHud(false);
                        }
                    },
                    playpause: function () { togglePlayPause(); }
                });
                Lampa.Controller.toggle('glutv_player');
            } catch (e) {}
        }

        bindTap(closeBtn, function () {
            closeCleanYtOverlay(true);
        });
        bindTap(centerBtn, function () {
            togglePlayPause();
        });
        bindTap(rewBtn, function () {
            seekDelta(-15);
        });
        bindTap(playBtn, function () {
            togglePlayPause();
        });
        bindTap(fwdBtn, function () {
            seekDelta(15);
        });
        bindTap(ccBtn, function () {
            session.ccEnabled = !session.ccEnabled;
            applyCaptions(session.player, session.lang, session.ccEnabled);
            showHud(true);
        });
        bindTap(stopBtn, function () {
            closeCleanYtOverlay(true);
        });
        bindTap(hudBarHit, function (e) {
            if (!session.player || session.destroyed) return;
            var dur = safeCallPlayerNum(session.player, 'getDuration');
            if (!(dur > 0)) return;
            var rect = null;
            try {
                if (typeof hudBarHit.getBoundingClientRect === 'function') {
                    rect = hudBarHit.getBoundingClientRect();
                }
            } catch (er) {}
            if (!rect || !(rect.width > 0)) return;
            var clientX = 0;
            if (e && e.changedTouches && e.changedTouches[0] && typeof e.changedTouches[0].clientX === 'number') {
                clientX = e.changedTouches[0].clientX;
            } else if (e && typeof e.clientX === 'number') {
                clientX = e.clientX;
            }
            var ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
            try {
                if (typeof session.player.seekTo === 'function') {
                    session.player.seekTo(ratio * dur, true);
                }
            } catch (es) {}
            showHud(true);
        });

        var lastOverlayTouchTs = 0;
        function handleBackdropTap(e) {
            if (session.destroyed) return;
            if (e && e.target && e.target !== overlay) return;
            if (!session.hudVisible) {
                showHud(session.state === 1);
            } else {
                togglePlayPause();
            }
        }
        addActiveListener(overlay, 'touchend', function (e) {
            if (e && e.target && e.target !== overlay) return;
            if (e && typeof e.preventDefault === 'function') e.preventDefault();
            lastOverlayTouchTs = Date.now();
            handleBackdropTap(e);
        });
        addActiveListener(overlay, 'click', function (e) {
            if (e && e.target && e.target !== overlay) return;
            if (Date.now() - lastOverlayTouchTs < 450) return;
            handleBackdropTap(e);
        });

        applyCrop();
        session.resizeHandler = function () {
            if (!session.destroyed) applyCrop();
        };
        window.addEventListener('resize', session.resizeHandler);

        document.body.appendChild(overlay);
        registerController();
        acquirePlaybackKeepAlive(session);
        updateBadgeText();
        updateControlsState();

        session.progressTimer = setInterval(function () {
            if (!session.destroyed && session.player) updateHud();
        }, 500);

        loadYouTubeIframeApi(function (err) {
            if (session.destroyed) return;
            if (err || !window.YT || typeof window.YT.Player !== 'function') {
                fallbackToNative(tr('glu_yt_fallback', 'Оверлей YouTube недоступен — системный плеер'));
                return;
            }

            var vars = {
                autoplay: 1,
                controls: 0,
                hl: lang,
                cc_lang_pref: lang,
                cc_load_policy: 1,
                iv_load_policy: 3,
                disablekb: 1,
                rel: 0,
                modestbranding: 1,
                playsinline: 1,
                enablejsapi: 1
            };
            try {
                var proto = window.location && window.location.protocol;
                var orig = window.location && window.location.origin;
                if ((proto === 'http:' || proto === 'https:') && orig && orig !== 'null') {
                    vars.origin = orig;
                }
            } catch (eo) {}

            try {
                session.player = new window.YT.Player(elId, {
                    videoId: String(video.ytId),
                    width: '100%',
                    height: '100%',
                    playerVars: vars,
                    events: {
                        onReady: function () {
                            if (session.destroyed) return;
                            applyCrop();
                            if (session.ccEnabled) applyCaptions(session.player, lang, true);
                            updateHud();
                            showHud(true);
                            if (session.prebufSec > 0) {
                                try { session.player.playVideo(); } catch (ep) {}
                            } else {
                                setStatus('');
                                try { session.player.playVideo(); } catch (ep2) {}
                            }
                        },
                        onApiChange: function () {
                            if (session.destroyed) return;
                            if (session.ccEnabled) applyCaptions(session.player, lang, true);
                        },
                        onStateChange: function (ev) {
                            if (session.destroyed) return;
                            var st = (ev && typeof ev.data === 'number') ? ev.data : -1;
                            session.state = st;
                            if (st === 1) {
                                acquirePlaybackKeepAlive(session);
                                if (session.prebufSec > 0 && !session.prebufStarted && !session.prebufDone) {
                                    startPrebuf();
                                    return;
                                }
                                if (!session.prebufRunning) {
                                    setStatus('');
                                    scheduleHudHide();
                                }
                            } else if (st === 3) {
                                acquirePlaybackKeepAlive(session);
                            } else if (st === 2) {
                                releaseWakeLockOnly(session);
                                if (!session.prebufRunning) showHud(false);
                            } else if (st === 0) {
                                releaseWakeLockOnly(session);
                                if (session.index >= 0 && session.index + 1 < session.playlist.length) {
                                    openCleanYtPlayer(session.playlist[session.index + 1], session.playlist);
                                } else {
                                    closeCleanYtOverlay(true);
                                }
                                return;
                            }
                            updateHud();
                        },
                        onError: function (ev) {
                            if (session.destroyed) return;
                            var code = (ev && typeof ev.data !== 'undefined') ? ev.data : '';
                            if ((code === 101 || code === 150) && isTvOrAndroid() && window.Android && typeof Android.openYoutube === 'function') {
                                var yid = session.video && session.video.ytId;
                                closeCleanYtOverlay(true);
                                if (yid) {
                                    try { Android.openYoutube(yid); return; } catch (ea) {}
                                }
                            }
                            fallbackToNative(tr('glu_yt_fallback', 'Оверлей YouTube недоступен — системный плеер') + (code !== '' ? ' (' + code + ')' : ''));
                        }
                    }
                });
            } catch (ec) {
                fallbackToNative(tr('glu_yt_fallback', 'Оверлей YouTube недоступен — системный плеер'));
            }
        });
    }

    function openWatchPage(video, langOverride) {
        if (!video || !video.ytId || !window.Lampa || !Lampa.Activity || !Lampa.Activity.push) return;
        saveRecentCard(video);
        Lampa.Activity.push({
            component: 'glutv_watch',
            title: video.title || MENU_TITLE,
            video: video,
            ytId: video.ytId,
            langOverride: langOverride || getLampaLang(),
            url: '',
            page: 1
        });
    }

    function probeYtDlpHealth(server, callback) {
        var url = server + '/health';
        var done = false;
        function finish(ok) {
            if (done) return;
            done = true;
            callback(!!ok);
        }
        var timer = setTimeout(function () { finish(false); }, 2500);
        if (isTvOrAndroid() && window.Lampa && Lampa.Reguest) {
            try {
                var net = new Lampa.Reguest();
                net.timeout(2500);
                net.native(url, function () {
                    clearTimeout(timer);
                    finish(true);
                }, function () {
                    clearTimeout(timer);
                    finish(false);
                }, false, { dataType: 'text' });
                return;
            } catch (e) {}
        }
        var xhr;
        try { xhr = new XMLHttpRequest(); } catch (e2) { clearTimeout(timer); return finish(false); }
        try {
            xhr.open('GET', url, true);
            try { xhr.withCredentials = false; } catch (ewc) {}
            xhr.timeout = 2500;
        } catch (e3) { clearTimeout(timer); return finish(false); }
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;
            clearTimeout(timer);
            finish(xhr.status >= 200 && xhr.status < 300);
        };
        xhr.onerror = function () { clearTimeout(timer); finish(false); };
        xhr.ontimeout = function () { clearTimeout(timer); finish(false); };
        try { xhr.send(null); } catch (e4) { clearTimeout(timer); finish(false); }
    }

    function playViaYtDlpServer(video, server, lang, list) {
        if (!video || !video.ytId || !YT_ID_RE.test(video.ytId)) return;
        var srv = safeHttpUrl(server).replace(/\/+$/, '');
        if (!srv) return playDirect(video, lang, list);
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 4000;
        saveRecentCard(video);

        var useLang = lang || getLampaLang();
        var id = String(video.ytId);
        var title = stripTags(video.title || video.name || MENU_TITLE) || MENU_TITLE;
        var subCode = String(useLang || 'en').toLowerCase().substring(0, 2);
        var playUrl = srv + '/play?id=' + encodeURIComponent(id) +
            '&max_h=1080&lang=' + encodeURIComponent(useLang);
        var subsList = [{
            index: 0,
            label: subCode.toUpperCase() + ' (YT-DLP)',
            lang: subCode,
            url: srv + '/subtitles?id=' + encodeURIComponent(id) + '&lang=' + encodeURIComponent(subCode)
        }];
        if (subCode !== 'en') {
            subsList.push({
                index: 1,
                label: 'EN (YT-DLP)',
                lang: 'en',
                url: srv + '/subtitles?id=' + encodeURIComponent(id) + '&lang=en'
            });
        }

        function launch() {
            var playItem = {
                title: title,
                url: playUrl,
                subtitles: subsList,
                timeline: { hash: 'glutv_' + id, title: title }
            };
            try {
                if (window.Lampa && Lampa.Player && typeof Lampa.Player.play === 'function') {
                    if (Lampa.Player.listener && typeof Lampa.Player.listener.follow === 'function') {
                        var onReadySubs = function () {
                            try { Lampa.Player.listener.remove('ready', onReadySubs); } catch (er) {}
                            setTimeout(function () {
                                try {
                                    if (Lampa.Player && typeof Lampa.Player.subtitles === 'function') {
                                        Lampa.Player.subtitles(subsList);
                                    }
                                } catch (es) {}
                            }, 120);
                        };
                        try { Lampa.Player.listener.follow('ready', onReadySubs); } catch (ef) {}
                    }
                    launchShieldedLampaPlayer(playItem);
                    return;
                }
                throw new Error('Lampa.Player.play unavailable');
            } catch (ep) {
                play_lock_until = 0;
                playDirect(video, useLang, list);
            }
        }

        if (isTvOrAndroid()) {
            probeYtDlpHealth(srv, function (healthy) {
                if (!healthy) {
                    play_lock_until = 0;
                    if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                        Lampa.Noty.show(tr('glu_ytdlp_offline', 'Сервер yt-dlp недоступен — пробуем резервный запуск'));
                    }
                    playDirect(video, useLang, list);
                    return;
                }
                launch();
            });
        } else {
            launch();
        }
    }

    function buildYoutubePlayItem(v) {
        if (!v || !v.ytId || !YT_ID_RE.test(v.ytId)) return null;
        var id = String(v.ytId);
        var rawTitle = v.title || v.name || MENU_TITLE;
        var title = stripTags(rawTitle) || MENU_TITLE;
        return markShieldedPlayData({
            title: title,
            subtitle: 'Glu.tv · YouTube',
            id: id,
            youtube: true,
            url: 'https://www.youtube.com/watch?v=' + id,
            thumbnail: 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg',
            timeline: { hash: 'glutv_' + id, title: title }
        });
    }

    function playYoutubeNative(video, list) {
        if (!video || !video.ytId || !YT_ID_RE.test(video.ytId)) return;
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 2000;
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
            if (!item || !isSafeKey(item.id) || Object.prototype.hasOwnProperty.call(seen, item.id)) continue;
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
                launchShieldedLampaPlayer(chosen);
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
            if (activeComp !== 'glutv_watch') openWatchPage(video);
        }
    }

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
                launchShieldedLampaPlayer(playData);
                disableDefaultSubtitles();
                return;
            }
            play_lock_until = 0;
            if (res && res.reason && window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                Lampa.Noty.show('YouTube: ' + res.reason);
            }
            if (tryAndroidOpenYoutube(video.ytId)) return;
            openCleanYtPlayer(video, list);
        });
    }

    function openVideo(video, list) {
        if (!video || !video.ytId) return;
        var gp = getGlobalPlayerSetting();
        if (isInnerPlayerSetting(gp)) {
            openCleanYtPlayer(video, list);
            return;
        }
        var server = getYtDlpServer();
        if (server) {
            playViaYtDlpServer(video, server, getLampaLang(), list);
            return;
        }
        playDirect(video, null, list);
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
                if (!Object.prototype.hasOwnProperty.call(genre_cache, slug) || !isSafeKey(slug)) continue;
                var arr = genre_cache[slug] || [];
                for (var i = 0; i < arr.length; i++) {
                    var c = arr[i];
                    if (!c || !isSafeKey(c.ytId) || Object.prototype.hasOwnProperty.call(seen, c.ytId)) continue;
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

    function setupCard(card, video, list) {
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
                var searchCard = { is_search: true, title: tr('glu_search', 'Поиск'), params: { module: getCardModules() } };
                queue = GLU_GENRES.slice();
                var initial = queue.splice(0, 3);
                loadBatch(initial, function (lines) {
                    var out = [{ title: tr('glu_search', 'Поиск'), results: [searchCard] }];
                    var recent = getRecentList();
                    if (recent.length) {
                        for (var r = 0; r < recent.length; r++) recent[r].params = { module: getCardModules() };
                        out.push({
                            title: tr('glu_recent', 'Недавно просмотренное'),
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

        var secGetList = function () { return allCards; };
        bindCategoryScroll(comp, loadChunk, state, secGetList);
        return comp;
    }

    function SearchPage(object) {
        var comp = Lampa.Maker.make('Category', object);
        var lastCards = [];
        comp.use({
            onCreate: function () {
                var self = this;
                gluSearchLocal(object.query, function (err, cards) {
                    lastCards = cards || [];
                    if (!err && lastCards.length) self.build({ results: lastCards, total_pages: 1 });
                    else self.empty();
                });
            },
            onInstance: makeCardSetup(function () { return lastCards; })
        });
        return comp;
    }

    function WatchPage(object) {
        this.html = document.createElement('div');
        this.html.className = 'glu-watch';
        this.iframe = null;
        this.object = object;
        this.curLang = (object && object.langOverride) || getLampaLang();
        this.tracks = [];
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

        var audioBtn = document.createElement('div');
        audioBtn.className = 'glu-watch__btn selector';
        audioBtn.textContent = tr('glu_audio_btn', 'Озвучка: ') + '...';
        function updateAudioLabel() {
            if (!self.tracks || self.tracks.length < 2) {
                audioBtn.textContent = tr('glu_audio_orig', 'Оригинал (1 дорожка)');
                return;
            }
            if (getHlsApiBase() || getGatewayApiBase()) {
                var cur = self.tracks[0];
                for (var i = 0; i < self.tracks.length; i++) {
                    if (self.tracks[i].code === self.curLang) { cur = self.tracks[i]; break; }
                }
                audioBtn.textContent = tr('glu_audio_btn', 'Озвучка: ') + (cur ? cur.name : self.curLang.toUpperCase()) + ' (' + self.tracks.length + ')';
            } else {
                audioBtn.textContent = tr('glu_audio_in_gear', 'Озвучки: ') + self.tracks.length + tr('glu_audio_gear_suffix', ' (в ⚙ плеера)');
            }
        }
        fetchYtAudioTracks(this.object.ytId, this.curLang, function (tracks) {
            self.tracks = tracks || [];
            updateAudioLabel();
        });
        audioBtn.addEventListener('click', function () {
            if (!self.tracks || self.tracks.length < 2) {
                if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show(tr('glu_audio_inplayer', 'Дорожки доступны в плеере (⚙)'));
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
                    title: tr('glu_audio_pick', 'Выбор озвучки'),
                    items: items,
                    onSelect: function (item) {
                        if (!item || !item.track) return;
                        self.curLang = item.track.code || 'ru';
                        updateAudioLabel();
                        play_lock_until = 0;
                        var srv = getYtDlpServer();
                        var vidObj = { ytId: self.object.ytId, title: (self.object.video && self.object.video.title) || self.object.title || MENU_TITLE };
                        if (!isInnerPlayerSetting(getGlobalPlayerSetting()) && srv) {
                            playViaYtDlpServer(vidObj, srv, self.curLang, [vidObj]);
                        } else if (getHlsApiBase() || getGatewayApiBase()) {
                            playDirect(vidObj, self.curLang, [vidObj]);
                        } else if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                            Lampa.Noty.show(tr('glu_audio_inplayer', 'Переключите в ⚙ → Звуковая дорожка внутри плеера'));
                        }
                    },
                    onBack: function () { try { Lampa.Controller.toggle('content'); } catch (e) {} }
                });
            }
        });
        bar.appendChild(audioBtn);
        inner.appendChild(bar);

        var playerBox = document.createElement('div');
        playerBox.className = 'glu-watch__player';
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
        titleEl.className = 'glu-watch__title';
        titleEl.textContent = (this.object.video && this.object.video.title) || this.object.title || '';
        inner.appendChild(titleEl);

        var hintEl = document.createElement('div');
        hintEl.className = 'glu-watch__hint';
        hintEl.textContent = tr('glu_audio_hint', 'Для смены озвучки нажмите ⚙ → Звуковая дорожка внутри плеера');
        inner.appendChild(hintEl);

        this.html.appendChild(inner);
        this._kaSession = {
            destroyed: false,
            state: 1,
            prevScreensaverEnabled: false,
            screensaverDisabled: false,
            keepAliveTimer: null,
            wakeLock: null,
            visibilityHandler: null
        };
        acquirePlaybackKeepAlive(this._kaSession);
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
        if (this._kaSession) {
            this._kaSession.destroyed = true;
            releasePlaybackKeepAlive(this._kaSession);
            this._kaSession = null;
        }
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
        var lastResults = [];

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
                    if (err || !cards || !cards.length) { lastResults = []; return oncomplite([]); }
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
                name: 'glutv_prebuf',
                type: 'select',
                values: {
                    '0': tr('glu_prebuf_0', 'Выкл (0 сек)'),
                    '5': tr('glu_prebuf_5', '5 сек'),
                    '8': tr('glu_prebuf_8', '8 сек')
                },
                default: '5'
            },
            field: {
                name: tr('glu_prebuf_name', 'Предбуферизация старта'),
                description: tr('glu_prebuf_descr', 'Сколько секунд накопить перед стартом воспроизведения во встроенном оверлее YouTube')
            }
        });
        Lampa.SettingsApi.addParam({
            component: 'glutv',
            param: {
                name: 'glutv_ytdlp_server',
                type: 'input',
                values: '',
                default: ''
            },
            field: {
                name: tr('glu_ytdlp_name', 'Сервер yt-dlp (для внешнего плеера)'),
                description: tr('glu_ytdlp_descr', 'Опционально: URL (например http://192.168.1.x:8765), используется только если в Настройки → Плеер выбран внешний плеер')
            }
        });
        if (!isTvOrAndroid()) {
            Lampa.SettingsApi.addParam({
                component: 'glutv',
                param: { name: 'glutv_proxy', type: 'input', values: '', default: DEFAULT_PROXY || 'off' },
                field: {
                    name: tr('glu_proxy_name', 'CORS-прокси (для Web)'),
                    description: tr('glu_proxy_descr', 'Используется только в браузере; на Android TV запросы идут напрямую')
                }
            });
        }
    }

    function init() {
        initLang();
        installHistoryIsolation();
        installBufferPluginShield();
        setTimeout(function () {
            installHistoryIsolation();
            installBufferPluginShield();
        }, 2500);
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
        getGlobalPlayerSetting: getGlobalPlayerSetting,
        isInnerPlayerSetting: isInnerPlayerSetting,
        getYtDlpServer: getYtDlpServer,
        getSettingPrebuf: getSettingPrebuf,
        buildYoutubePlayItem: buildYoutubePlayItem,
        isBufferShieldActive: isBufferShieldActive,
        markShieldedPlayData: markShieldedPlayData,
        shieldWrapVideoCurrentTime: shieldWrapVideoCurrentTime,
        shieldUnwrapVideoCurrentTime: shieldUnwrapVideoCurrentTime,
        playYoutubeNative: playYoutubeNative,
        openCleanYtPlayer: openCleanYtPlayer,
        openVideo: openVideo,
        getLampaLang: getLampaLang,
        getTargetAudioLangs: getTargetAudioLangs,
        extractVideoId: extractVideoId,
        gluParseGenreHtml: gluParseGenreHtml,
        gluLoadGenre: gluLoadGenre,
        gluSortCards: gluSortCards,
        gluBuildEmbedUrl: gluBuildEmbedUrl,
        getRecentList: getRecentList,
        saveRecentCard: saveRecentCard,
        isAllowedHost: isAllowedHost,
        isPrivateOrLocalHost: isPrivateOrLocalHost,
        isSafeKey: isSafeKey,
        safeJsonParse: safeJsonParse,
        safeHttpUrl: safeHttpUrl,
        stripTags: stripTags
    };

    try { installSearchProtection(); } catch (e) {}
    start();
})();
