(function () {
    'use strict';

    if (window.aifilmflix_lampa_plugin) return;
    window.aifilmflix_lampa_plugin = true;

    var PLUGIN_NAME = 'aifilmflix';
    var PLUGIN_VERSION = '2.1.0';
    var MENU_TITLE = 'AIFilmFlix';
    var SETTINGS_PREFIX = 'aifilmflix_';
    var HISTORY_SOURCE = 'aifilmflix';
    var RECENT_KEY = 'aif_recent_v1';
    var RECENT_LIMIT = 12;
    var WINDOW_ADAPTER = '__aifilmflix_adapter';

    var AIFILMFLIX_BASE = 'https://aifilmflix.com';
    var AIFILMFLIX_TIMEOUT = 15000;
    var AIFILMFLIX_MAX_HTML = 950000;
    var SCROLL_PAUSE_MS = 450;
    var NET_CACHE_MAX = 12;
    var NET_CACHE_TTL = 5 * 60 * 1000;
    var YT_CACHE_MAX = 10;
    var YT_CACHE_TTL = 20 * 60 * 1000;
    var AUDIO_CACHE_MAX = 48;
    var AUDIO_CACHE_TTL = 6 * 60 * 60 * 1000;
    var AUDIO_BREAKER_MS = 15 * 60 * 1000;
    var AUDIO_PROBE_DEBOUNCE_MS = 650;
    var AUDIO_PROBE_COOLDOWN_MS = 2500;

    var ALLOWED_HOSTS = [
        'aifilmflix.com',
        'youtube.com',
        'youtube-nocookie.com',
        'youtu.be',
        'youtubei.googleapis.com',
        'googlevideo.com',
        'i.ytimg.com',
        'yt3.ggpht.com',
        'yt3.googleusercontent.com',
        'player.vimeo.com',
        'vimeo.com',
        'vimeocdn.com',
        'akamaized.net'
    ];

    var PROXY_REQUIRED_HOSTS = ['youtubei.googleapis.com'];
    var PROXY_FALLBACKS = [
        'https://api.allorigins.win/raw?url=',
        'https://cors.x2u.in?url='
    ];

    var GENRES_LIST = [
        { slug: 'sci-fi',            key: 'aif_g_scifi',      fallback: 'Sci-Fi' },
        { slug: 'romance',           key: 'aif_g_romance',    fallback: 'Romance' },
        { slug: 'comedy',            key: 'aif_g_comedy',     fallback: 'Comedy' },
        { slug: 'fantasy',           key: 'aif_g_fantasy',    fallback: 'Fantasy' },
        { slug: 'horror',            key: 'aif_g_horror',     fallback: 'Horror' },
        { slug: 'drama',             key: 'aif_g_drama',      fallback: 'Drama' },
        { slug: 'animation',         key: 'aif_g_animation',  fallback: 'Animation' },
        { slug: 'thriller',          key: 'aif_g_thriller',   fallback: 'Thriller' },
        { slug: 'action',            key: 'aif_g_action',     fallback: 'Action' },
        { slug: 'history-and-epics', key: 'aif_g_history',    fallback: 'History & Epics' },
        { slug: 'family',            key: 'aif_g_family',     fallback: 'Family' },
        { slug: 'pet-comedy',        key: 'aif_g_petcomedy',  fallback: 'Pet Comedy' },
        { slug: 'anime',             key: 'aif_g_anime',      fallback: 'Anime' },
        { slug: 'western',           key: 'aif_g_western',    fallback: 'Western' },
        { slug: 'festivals',         key: 'aif_g_festivals',  fallback: 'Festivals' },
        { slug: 'crime-and-noir',    key: 'aif_g_crimenoir',  fallback: 'Crime & Noir' },
        { slug: 'true-crime',        key: 'aif_g_truecrime',  fallback: 'True Crime' }
    ];

    var SETTING_KEYS = [
        'aifilmflix_vertical_hidden',
        'aifilmflix_codec_mode',
        'aifilmflix_max_quality',
        'aifilmflix_poster_quality',
        'aifilmflix_audio_lang',
        'aifilmflix_audio_badge',
        'aifilmflix_subtitle_lang',
        'aifilmflix_max_cards_row',
        'aifilmflix_proxy_enabled',
        'aifilmflix_proxy',
        'aifilmflix_gateway_api',
        'aifilmflix_hls_api',
        'aifilmflix_prebuf',
        'aifilmflix_ytdlp_server'
    ];

    var ICON_MENU = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" stroke-width="2"/><polygon points="10,8.5 16,12 10,15.5" fill="currentColor"/></svg>';
    var ICON_SEARCH = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';

    var STYLE = [
        '.items-line .card--aifilmflix { width: 21em; }',
        '.card--aifilmflix .card__view { padding-bottom: 56.25%; margin-bottom: 0.7em; }',
        '.card--aifilmflix .card__img { object-fit: cover; }',
        '.card--aifilmflix .card__title { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.3; max-height: 2.6em; }',
        '.card__aif-badge { position: absolute; left: 0.6em; bottom: 0.6em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(0, 0, 0, 0.78); font-size: 0.78em; font-weight: 700; line-height: 1.2; color: #fff; }',
        '.card__aif-audio { position: absolute; right: 0.6em; bottom: 0.6em; padding: 0.18em 0.45em; border-radius: 0.35em; background: rgba(16, 185, 129, 0.88); color: #fff; font-size: 0.72em; font-weight: 700; line-height: 1.2; text-transform: uppercase; pointer-events: none; z-index: 2; }',
        '.card__aif-score { position: absolute; right: 0.6em; top: 0.6em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(24, 144, 255, 0.9); font-size: 0.74em; font-weight: 700; color: #fff; }',
        '.card--aif-tile .card__view { background: rgba(255, 255, 255, 0.08); }',
        '.card--aif-tile .card__img { display: none !important; }',
        '.card--aif-tile .card__aif-tile-lbl { position: absolute; top: 50%; left: 50%; -webkit-transform: translate(-50%, -50%); transform: translate(-50%, -50%); width: 84%; text-align: center; font-size: 1.25em; font-weight: 700; color: #fff; opacity: 0.9; }',
        '.card--aif-search svg { position: absolute; top: 50%; left: 50%; -webkit-transform: translate(-50%, -50%); transform: translate(-50%, -50%); width: 3em; height: 3em; opacity: 0.85; }',
        '.aif-watch { padding: 0 1.5em 3em; }',
        '.aif-watch__inner { margin: 0 auto; max-width: 72em; }',
        '.aif-watch__bar { display: flex; flex-wrap: wrap; margin-bottom: 0.8em; }',
        '.aif-watch__btn { padding: 0.5em 1em; margin-right: 0.8em; margin-bottom: 0.5em; border-radius: 0.5em; background: rgba(255, 255, 255, 0.12); color: #fff; font-weight: 600; cursor: pointer; }',
        '.aif-watch__btn.focus, .aif-watch__btn:hover { background: #fff; color: #000; }',
        '.aif-watch__player { position: relative; padding-top: 56.25%; background: #000; border-radius: 0.8em; overflow: hidden; }',
        'body.selectbox--open .aif-watch__player { display: none !important; }',
        '.aif-watch__player iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }',
        '.aif-watch__title { margin-top: 0.8em; font-size: 1.5em; font-weight: 600; }',
        '.aif-watch__meta { margin-top: 0.4em; font-size: 1.05em; opacity: 0.82; }',
        '.aif-watch__desc { margin-top: 0.5em; font-size: 1em; opacity: 0.72; line-height: 1.4; }',
        '.aif-watch__hint { margin-top: 0.45em; font-size: 0.95em; opacity: 0.65; }',
        '.aif-yt-overlay { position: fixed; left: 0; top: 0; right: 0; bottom: 0; z-index: 9999; background: #000; overflow: hidden; }',
        '.aif-yt-frame { position: absolute; left: 0; top: -300px; -webkit-transform-origin: left top; transform-origin: left top; -webkit-transform: scale(0.5); transform: scale(0.5); pointer-events: none; }',
        '.aif-yt-frame iframe { width: 100%; height: 100%; border: 0; pointer-events: none; }',
        '.aif-yt-status { position: absolute; top: 50%; left: 50%; -webkit-transform: translate(-50%, -50%); transform: translate(-50%, -50%); padding: 0.7em 1.3em; border-radius: 0.6em; background: rgba(0, 0, 0, 0.78); color: #fff; font-size: 1.35em; font-weight: 600; z-index: 10002; pointer-events: none; text-align: center; }',
        '.aif-yt-status.is-hidden { display: none; }',
        '.aif-yt-close { position: absolute; top: 1.1em; left: 1.3em; width: 2.8em; height: 2.8em; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.25); background: rgba(0, 0, 0, 0.62); color: #fff; font-size: 1.25em; font-weight: 700; line-height: 1; display: -webkit-flex; display: flex; -webkit-align-items: center; align-items: center; -webkit-justify-content: center; justify-content: center; z-index: 10003; pointer-events: auto; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-transition: opacity 0.2s ease, background 0.15s ease; transition: opacity 0.2s ease, background 0.15s ease; }',
        '.aif-yt-close:hover, .aif-yt-close:active { background: rgba(255, 77, 79, 0.8); }',
        '.aif-yt-close.is-hidden { opacity: 0; pointer-events: none; }',
        '.aif-yt-center-btn { position: absolute; top: 50%; left: 50%; -webkit-transform: translate(-50%, -50%); transform: translate(-50%, -50%); width: 4.4em; height: 4.4em; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.35); background: rgba(0, 0, 0, 0.6); color: #fff; font-size: 1.2em; font-weight: 700; line-height: 1; display: -webkit-flex; display: flex; -webkit-align-items: center; align-items: center; -webkit-justify-content: center; justify-content: center; z-index: 10003; pointer-events: auto; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-transition: opacity 0.2s ease, background 0.15s ease; transition: opacity 0.2s ease, background 0.15s ease; }',
        '.aif-yt-center-btn:hover, .aif-yt-center-btn:active { background: rgba(0, 0, 0, 0.82); }',
        '.aif-yt-center-btn.is-hidden { opacity: 0; pointer-events: none; }',
        '.aif-yt-hud { position: absolute; left: 0; right: 0; bottom: 0; padding: 1.8em 2.2em 1.4em; background: -webkit-linear-gradient(top, rgba(0,0,0,0), rgba(0,0,0,0.88)); background: linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.88)); color: #fff; z-index: 10001; pointer-events: none; -webkit-transition: opacity 0.2s ease; transition: opacity 0.2s ease; }',
        '.aif-yt-hud.is-hidden { opacity: 0; }',
        '.aif-yt-hud.is-hidden .aif-yt-hud__controls, .aif-yt-hud.is-hidden .aif-yt-hud__bar-hit { pointer-events: none; }',
        '.aif-yt-hud__title { font-size: 1.45em; font-weight: 600; margin-bottom: 0.35em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
        '.aif-yt-hud__meta { font-size: 1.05em; opacity: 0.88; margin-bottom: 0.25em; display: -webkit-flex; display: flex; -webkit-justify-content: space-between; justify-content: space-between; }',
        '.aif-yt-hud__bar-hit { pointer-events: auto; padding: 0.7em 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }',
        '.aif-yt-hud__bar { position: relative; height: 0.42em; background: rgba(255, 255, 255, 0.24); border-radius: 0.21em; overflow: hidden; }',
        '.aif-yt-hud__buf { position: absolute; left: 0; top: 0; bottom: 0; width: 0%; background: rgba(255, 255, 255, 0.42); }',
        '.aif-yt-hud__pos { position: absolute; left: 0; top: 0; bottom: 0; width: 0%; background: #ff4d4f; }',
        '.aif-yt-hud__controls { pointer-events: auto; display: -webkit-flex; display: flex; -webkit-align-items: center; align-items: center; -webkit-justify-content: center; justify-content: center; -webkit-flex-wrap: wrap; flex-wrap: wrap; gap: 0.65em; margin-top: 0.45em; }',
        '.aif-yt-hud__btn { min-height: 2.8em; padding: 0.45em 1em; margin: 0.15em 0.3em; border-radius: 0.55em; border: 1px solid rgba(255, 255, 255, 0.2); background: rgba(255, 255, 255, 0.14); color: #fff; font-size: 1.05em; font-weight: 600; line-height: 1.2; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-transition: background 0.15s ease, border-color 0.15s ease; transition: background 0.15s ease, border-color 0.15s ease; }',
        '.aif-yt-hud__btn:hover, .aif-yt-hud__btn:active { background: rgba(255, 255, 255, 0.3); }',
        '.aif-yt-hud__btn--play { min-width: 3.4em; background: rgba(255, 255, 255, 0.24); }',
        '.aif-yt-hud__btn--cc.is-active { background: rgba(255, 77, 79, 0.88); border-color: rgba(255, 255, 255, 0.45); color: #fff; }',
        '.aif-yt-hud__btn--stop { background: rgba(255, 77, 79, 0.28); border-color: rgba(255, 77, 79, 0.55); }',
        '@media screen and (max-width: 768px), (orientation: portrait) { .aif-watch__player { padding-top: 0; height: 58vh; min-height: 26em; } .aif-yt-hud { padding: 1.4em 1.2em 1.1em; } .aif-yt-hud__btn { min-height: 2.7em; padding: 0.4em 0.78em; font-size: 0.96em; } }',
        '@media screen and (max-width: 480px) { .items-line .card--aifilmflix { width: 18em; } }'
    ].join('\n');

    var LANG = {
        aif_title:              { ru: 'AIFilmFlix', uk: 'AIFilmFlix', be: 'AIFilmFlix', en: 'AIFilmFlix' },
        aif_search:             { ru: 'Поиск', uk: 'Пошук', be: 'Пошук', en: 'Search' },
        aif_search_hint:        { ru: 'Введите запрос на английском (напр. cyberpunk, noir)', uk: 'Введіть запит англійською (напр. cyberpunk, noir)', be: 'Увядзіце запыт на англійскай (напр. cyberpunk, noir)', en: 'Search AI films on AIFilmFlix (English)' },
        aif_search_empty:       { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', be: 'Нічога не знойдзена', en: 'Nothing found' },
        aif_genres:             { ru: 'Жанры', uk: 'Жанри', be: 'Жанры', en: 'Genres' },
        aif_series:             { ru: 'Сериалы', uk: 'Серіали', be: 'Серыялы', en: 'Series' },
        aif_creators:           { ru: 'Авторы', uk: 'Автори', be: 'Аўтары', en: 'Creators' },
        aif_new:                { ru: 'Новинки', uk: 'Новинки', be: 'Навінкі', en: 'New' },
        aif_recent:             { ru: 'Недавно смотрели', uk: 'Нещодавно дивились', be: 'Нядаўна глядзелі', en: 'Recently Watched' },
        aif_featured:           { ru: 'Подборка', uk: 'Добірка', be: 'Падборка', en: 'Featured' },
        aif_episode:            { ru: 'Серия', uk: 'Серія', be: 'Серыя', en: 'Episode' },
        aif_episodes:           { ru: 'Серии', uk: 'Серії', be: 'Серыі', en: 'Episodes' },
        aif_loading:            { ru: 'Загрузка плеера...', uk: 'Завантаження плеєра...', be: 'Загрузка плэера...', en: 'Loading player...' },
        aif_prebuf_name:        { ru: 'Предбуферизация YouTube', uk: 'Передбуферизація YouTube', be: 'Перадбуферызацыя YouTube', en: 'YouTube Pre-buffer' },
        aif_prebuf_descr:       { ru: 'Сколько секунд буфера накопить перед стартом YouTube-плеера', uk: 'Скільки секунд буфера накопичити перед стартом YouTube-плеєра', be: 'Колькі секунд буфера назапасіць перад стартам YouTube-плэера', en: 'Seconds of buffer to preload before starting YouTube playback' },
        aif_prebuf_0:           { ru: 'Выкл (0 сек)', uk: 'Вимк (0 сек)', be: 'Выкл (0 сек)', en: 'Off (0 sec)' },
        aif_prebuf_5:           { ru: '5 сек', uk: '5 сек', be: '5 сек', en: '5 sec' },
        aif_prebuf_8:           { ru: '8 сек', uk: '8 сек', be: '8 сек', en: '8 sec' },
        aif_ytdlp_name:         { ru: 'Сервер yt-dlp', uk: 'Сервер yt-dlp', be: 'Сервер yt-dlp', en: 'yt-dlp Server' },
        aif_ytdlp_descr:        { ru: 'Опционально: URL сервера yt-dlp для внешнего плеера Lampa', uk: 'Опціонально: URL сервера yt-dlp для зовнішнього плеєра Lampa', be: 'Апцыянальна: URL сервера yt-dlp для знешняга плэера Lampa', en: 'Optional: yt-dlp server URL for external Lampa player' },
        aif_ytdlp_offline:      { ru: 'Сервер yt-dlp недоступен — пробуем резервный запуск', uk: 'Сервер yt-dlp недоступний — пробуємо резервний запуск', be: 'Сервер yt-dlp недаступны — спрабуем рэзервовы запуск', en: 'yt-dlp server unavailable — trying fallback' },
        aif_stop:               { ru: 'Стоп', uk: 'Стоп', be: 'Стоп', en: 'Stop' },
        aif_close:              { ru: 'Закрыть', uk: 'Закрити', be: 'Закрыць', en: 'Close' },
        aif_rewind_15:          { ru: '⏪ -15с', uk: '⏪ -15с', be: '⏪ -15с', en: '⏪ -15s' },
        aif_forward_15:         { ru: '+15с ⏩', uk: '+15с ⏩', be: '+15с ⏩', en: '+15s ⏩' },
        aif_buffering:          { ru: 'Буферизация...', uk: 'Буферизація...', be: 'Буферызацыя...', en: 'Buffering...' },
        aif_paused:             { ru: 'Пауза', uk: 'Пауза', be: 'Паўза', en: 'Paused' },
        aif_cc_on:              { ru: 'CC', uk: 'CC', be: 'CC', en: 'CC' },
        aif_cc_off:             { ru: 'CC: выкл', uk: 'CC: вимк', be: 'CC: выкл', en: 'CC: off' },
        aif_yt_fallback:        { ru: 'Оверлей YouTube недоступен — системный плеер', uk: 'Оверлей YouTube недоступний — системний плеєр', be: 'Аверлэй YouTube недаступны — сістэмны плэер', en: 'YouTube overlay unavailable — system player' },
        aif_sec:                { ru: 'сек', uk: 'сек', be: 'сек', en: 'sec' },
        aif_error:              { ru: 'Ошибка загрузки потока', uk: 'Помилка завантаження потоку', be: 'Памылка загрузкі патоку', en: 'Failed to load stream' },
        aif_back:               { ru: 'Назад', uk: 'Назад', be: 'Назад', en: 'Back' },
        aif_ext_player:         { ru: 'Открыть в плеере Lampa', uk: 'Відкрити в плеєрі Lampa', be: 'Адкрыць у плэеры Lampa', en: 'Open in Lampa Player' },
        aif_iframe_hint:        { ru: 'Для смены озвучки или субтитров используйте настройки плеера', uk: 'Для зміни озвучки або субтитрів використовуйте налаштування плеєра', be: 'Для змены агучкі ці субтытраў выкарыстоўвайце налады плэера', en: 'Use the player settings icon to switch audio or subtitles' },
        aif_vertical_hidden:    { ru: 'Скрывать вертикальные (9:16)', uk: 'Приховувати вертикальні (9:16)', be: 'Хаваць вертыкальныя (9:16)', en: 'Hide vertical videos (9:16)' },
        aif_vertical_descr:     { ru: 'Скрывает вертикальные ролики 9:16 из лент и поиска', uk: 'Приховує вертикальні ролики 9:16 зі стрічок і пошуку', be: 'Хавае вертыкальныя ролікі 9:16 са стужак і пошуку', en: 'Hide 9:16 vertical videos from shelves and search' },
        aif_codec_mode:         { ru: 'Режим кодеков', uk: 'Режим кодеків', be: 'Рэжым кодэкаў', en: 'Codec mode' },
        aif_codec_descr:        { ru: 'Авто: H.264/AAC на старых ТВ и 4K AV1/VP9 на новых устройствах', uk: 'Авто: H.264/AAC на старих ТБ та 4K AV1/VP9 на нових пристроях', be: 'Аўта: H.264/AAC на старых ТБ і 4K AV1/VP9 на новых прыладах', en: 'Auto: H.264/AAC on legacy TVs, 4K AV1/VP9 on modern devices' },
        aif_max_quality:        { ru: 'Максимальное качество', uk: 'Максимальна якість', be: 'Максімальная якасць', en: 'Max quality' },
        aif_max_quality_descr:  { ru: 'Авто: до 720p на старых ТВ и до 2160p (4K) на новых', uk: 'Авто: до 720p на старих ТБ та до 2160p (4K) на нових', be: 'Аўта: да 720p на старых ТБ і да 2160p (4K) на новых', en: 'Auto: up to 720p on legacy TVs, up to 2160p (4K) on modern devices' },
        aif_poster_quality:     { ru: 'Качество постеров', uk: 'Якість постерів', be: 'Якасць постэраў', en: 'Poster quality' },
        aif_poster_descr:       { ru: 'Авто: mqdefault (320x180) на старых ТВ, hqdefault на новых', uk: 'Авто: mqdefault (320x180) на старих ТБ, hqdefault на нових', be: 'Аўта: mqdefault (320x180) на старых ТБ, hqdefault на новых', en: 'Auto: mqdefault (320x180) on legacy TVs, hqdefault on modern devices' },
        aif_audio_lang:         { ru: 'Язык аудио', uk: 'Мова аудіо', be: 'Мова аўдыё', en: 'Audio language' },
        aif_audio_descr:        { ru: 'Предпочитаемая аудиодорожка при наличии дубляжа', uk: 'Бажана аудіодоріжка за наявності дубляжу', be: 'Пераважная аўдыёдарожка пры наяўнасці дубляжу', en: 'Preferred audio track when dubbing is available' },
        aif_audio_badge:        { ru: 'Значок языка аудио', uk: 'Значок мови аудіо', be: 'Значок мовы аўдыё', en: 'Audio language badge' },
        aif_audio_badge_descr:  { ru: 'Показывать на карточке значок выбранной озвучки при наличии дубляжа', uk: 'Показувати на картці значок обраного озвучення за наявності дубляжу', be: 'Паказваць на картцы значок абранай агучкі пры наяўнасці дубляжу', en: 'Show preferred audio dub badge on focused cards when available' },
        aif_subtitle_lang:      { ru: 'Язык субтитров', uk: 'Мова субтитрів', be: 'Мова субтытраў', en: 'Subtitle language' },
        aif_subtitle_descr:     { ru: 'Язык субтитров (с автопереводом при наличии дорожки)', uk: 'Мова субтитрів (з автоперекладом за наявності доріжки)', be: 'Мова субтытраў (з аўтаперакладам пры наяўнасці дарожкі)', en: 'Preferred subtitle track language' },
        aif_max_cards_row:      { ru: 'Карточек в ряду', uk: 'Карток у ряді', be: 'Картак у шэрагу', en: 'Cards per row' },
        aif_max_cards_descr:    { ru: 'Ограничение карточек на полку для экономии памяти', uk: 'Обмеження карток на полицю для економії пам’яті', be: 'Абмежаванне картак на паліцу для эканоміі памяці', en: 'Maximum cards per row to keep memory usage low' },
        aif_proxy_enabled:      { ru: 'Использовать прокси', uk: 'Використовувати проксі', be: 'Выкарыстоўваць проксі', en: 'Use CORS proxy' },
        aif_proxy_enabled_descr:{ ru: 'Включает резервный CORS-прокси в браузере (на TV сначала идёт прямой запрос)', uk: 'Вмикає резервний CORS-проксі у браузері (на ТБ спочатку йде прямий запит)', be: 'Уключае рэзервовы CORS-проксі ў браўзеры (на ТБ спачатку ідзе прамы запыт)', en: 'Enable fallback CORS proxy on desktop web (TV tries direct first)' },
        aif_proxy:              { ru: 'Адрес прокси', uk: 'Адреса проксі', be: 'Адрас проксі', en: 'CORS Proxy URL' },
        aif_proxy_descr:        { ru: 'Опционально: URL вашего CORS-прокси (напр. Cloudflare Worker) для Web', uk: 'Опціонально: URL вашого CORS-проксі (напр. Cloudflare Worker) для Web', be: 'Апцыянальна: URL вашага CORS-проксі для Web', en: 'Optional: custom CORS proxy URL prefix for desktop web' },
        aif_gateway_api:        { ru: 'Gateway API', uk: 'Gateway API', be: 'Gateway API', en: 'Gateway API' },
        aif_gateway_descr:      { ru: 'Опционально: URL резервного JSON-шлюза потоков (поддерживает {id})', uk: 'Опціонально: URL резервного JSON-шлюзу потоків (підтримує {id})', be: 'Апцыянальна: URL рэзервовага JSON-шлюза патокаў (падтрымлівае {id})', en: 'Optional: custom JSON stream gateway URL (supports {id} placeholder)' },
        aif_hls_api:            { ru: 'HLS API', uk: 'HLS API', be: 'HLS API', en: 'HLS API' },
        aif_hls_descr:          { ru: 'Опционально: URL внешнего HLS-резолвера (.m3u8) для внешнего плеера', uk: 'Опціонально: URL зовнішнього HLS-резолвера (.m3u8) для зовнішнього плеєра', be: 'Апцыянальна: URL знешняга HLS-рэзолвера (.m3u8) для знешняга плэера', en: 'Optional: custom HLS resolver URL returning an .m3u8 stream' },
        aif_on:                 { ru: 'Вкл', uk: 'Увімк', be: 'Укл', en: 'On' },
        aif_off:                { ru: 'Выкл', uk: 'Вимк', be: 'Выкл', en: 'Off' },
        aif_auto:               { ru: 'Авто', uk: 'Авто', be: 'Аўта', en: 'Auto' },
        aif_compat:             { ru: 'Совместимость (H.264)', uk: 'Сумісність (H.264)', be: 'Сумяшчальнасць (H.264)', en: 'Compatible (H.264)' },
        aif_all:                { ru: 'Все (4K AV1/VP9)', uk: 'Усі (4K AV1/VP9)', be: 'Усе (4K AV1/VP9)', en: 'All (4K AV1/VP9)' },
        aif_original:           { ru: 'Оригинал', uk: 'Оригінал', be: 'Арыгінал', en: 'Original' },
        aif_g_scifi:            { ru: 'Фантастика (Sci-Fi)', uk: 'Фантастика (Sci-Fi)', be: 'Фантастыка (Sci-Fi)', en: 'Sci-Fi' },
        aif_g_romance:          { ru: 'Мелодрама', uk: 'Мелодрама', be: 'Меладрама', en: 'Romance' },
        aif_g_comedy:           { ru: 'Комедия', uk: 'Комедія', be: 'Камедыя', en: 'Comedy' },
        aif_g_fantasy:          { ru: 'Фэнтези', uk: 'Фентезі', be: 'Фэнтэзі', en: 'Fantasy' },
        aif_g_horror:           { ru: 'Ужасы', uk: 'Жахи', be: 'Жахі', en: 'Horror' },
        aif_g_drama:            { ru: 'Драма', uk: 'Драма', be: 'Драма', en: 'Drama' },
        aif_g_animation:        { ru: 'Анимация', uk: 'Анімація', be: 'Анімацыя', en: 'Animation' },
        aif_g_thriller:         { ru: 'Триллер', uk: 'Трилер', be: 'Трылер', en: 'Thriller' },
        aif_g_action:           { ru: 'Экшен', uk: 'Екшн', be: 'Экшн', en: 'Action' },
        aif_g_history:          { ru: 'История и эпос', uk: 'Історія та епос', be: 'Гісторыя і эпас', en: 'History & Epics' },
        aif_g_family:           { ru: 'Семейное', uk: 'Сімейне', be: 'Сямейнае', en: 'Family' },
        aif_g_petcomedy:        { ru: 'Комедии о питомцах', uk: 'Комедії про улюбленців', be: 'Камедыі пра гадаванцаў', en: 'Pet Comedy' },
        aif_g_anime:            { ru: 'Аниме', uk: 'Аніме', be: 'Анімэ', en: 'Anime' },
        aif_g_western:          { ru: 'Вестерн', uk: 'Вестерн', be: 'Вестэрн', en: 'Western' },
        aif_g_festivals:        { ru: 'Фестивали', uk: 'Фестивалі', be: 'Фестывалі', en: 'Festivals' },
        aif_g_crimenoir:        { ru: 'Криминал и нуар', uk: 'Кримінал і нуар', be: 'Крымінал і нуар', en: 'Crime & Noir' },
        aif_g_truecrime:        { ru: 'Тру-крайм', uk: 'Тру-крайм', be: 'Тру-крайм', en: 'True Crime' }
    };

    var activeNets = [];
    var netCache = [];
    var activeBlobUrls = [];
    var ytCache = {};
    var searchPoolCache = null;
    var searchPoolExpire = 0;
    var card_modules = null;
    var play_lock_until = 0;
    var activeTimers = [];
    var audioLangCache = {};
    var audioLangOrder = [];
    var audioProbeTimer = null;
    var audioProbeSeq = 0;
    var audioProbeGen = 0;
    var audioProbeInFlight = false;
    var audioProbeLastAt = 0;
    var audioProbeBlockedUntil = 0;
    var yt_api_state = 'idle';
    var yt_api_cbs = [];
    var yt_api_timer = null;
    var yt_api_poll = null;
    var active_yt_overlay = null;
    var yt_overlay_seq = 0;

    /* =========================== Polyfills & Utils ========================== */

    var polyMethods = ['toggleClass', 'removeClass', 'addClass', 'hasClass'];
    for (var pm = 0; pm < polyMethods.length; pm++) {
        (function (method) {
            if (typeof Object.prototype[method] !== 'function') {
                try {
                    Object.defineProperty(Object.prototype, method, {
                        value: function (classes, status) {
                            if (this && this.classList) {
                                var list = (classes || '').split(' ');
                                for (var ci = 0; ci < list.length; ci++) {
                                    var c = list[ci];
                                    if (!c) continue;
                                    var has = this.classList.contains(c);
                                    if (method === 'toggleClass') {
                                        if (status && !has) this.classList.add(c);
                                        else if (!status && has) this.classList.remove(c);
                                    } else if (method === 'addClass') {
                                        this.classList.add(c);
                                    } else if (method === 'removeClass') {
                                        this.classList.remove(c);
                                    }
                                }
                                if (method === 'hasClass') return this.classList.contains(classes);
                            }
                            return method === 'hasClass' ? false : this;
                        },
                        writable: true,
                        configurable: true,
                        enumerable: false
                    });
                } catch (e) {}
            }
        })(polyMethods[pm]);
    }

    function noop() {}

    function nowMs() {
        return new Date().getTime();
    }

    function trimStr(s) {
        if (s == null) return '';
        s = String(s);
        var start = 0, end = s.length, c;
        while (start < end) {
            c = s.charCodeAt(start);
            if (c !== 32 && c !== 9 && c !== 10 && c !== 13) break;
            start++;
        }
        while (end > start) {
            c = s.charCodeAt(end - 1);
            if (c !== 32 && c !== 9 && c !== 10 && c !== 13) break;
            end--;
        }
        return s.slice(start, end);
    }

    function decodeHtml(s) {
        if (s == null) return '';
        s = String(s);
        if (s.indexOf('&') < 0) return s;
        s = s.replace(/&amp;/g, '&');
        s = s.replace(/&lt;/g, '<');
        s = s.replace(/&gt;/g, '>');
        s = s.replace(/&quot;/g, '"');
        s = s.replace(/&#39;/g, "'");
        s = s.replace(/&#x27;/g, "'");
        s = s.replace(/&apos;/g, "'");
        s = s.replace(/&nbsp;/g, ' ');
        return s;
    }

    function stripTags(s) {
        if (!s) return '';
        var out = '', inTag = false, i, c;
        s = String(s);
        for (i = 0; i < s.length; i++) {
            c = s.charAt(i);
            if (c === '<') inTag = true;
            else if (c === '>') inTag = false;
            else if (!inTag) out += c;
        }
        return out;
    }

    function sanitizeText(s) {
        return trimStr(decodeHtml(stripTags(s)).replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' '));
    }

    function toInt(v, def) {
        if (v == null) return def || 0;
        var n = parseInt(v, 10);
        return isNaN(n) ? (def || 0) : n;
    }

    function toFloat(v, def) {
        if (v == null) return def || 0;
        var n = parseFloat(v);
        return isNaN(n) ? (def || 0) : n;
    }

    function splitGenres(str) {
        if (!str) return [];
        str = String(str);
        var out = [], buf = '', i, c, t;
        for (i = 0; i < str.length; i++) {
            c = str.charAt(i);
            if (c === ',' || c === '|' || c === ';') {
                t = trimStr(buf);
                if (t) out.push(t.toLowerCase());
                buf = '';
            } else {
                buf += c;
            }
        }
        t = trimStr(buf);
        if (t) out.push(t.toLowerCase());
        return out;
    }

    function joinGenres(genres) {
        if (!genres) return '';
        if (typeof genres === 'string') return genres;
        var s = '', i;
        for (i = 0; i < genres.length; i++) {
            if (i > 0) s += ' ';
            s += genres[i];
        }
        return s;
    }

    function trackTimer(id) {
        if (id) activeTimers.push(id);
        return id;
    }

    function clearTrackedTimers() {
        for (var i = 0; i < activeTimers.length; i++) {
            try { clearTimeout(activeTimers[i]); clearInterval(activeTimers[i]); } catch (e) {}
        }
        activeTimers.length = 0;
    }

    /* ========================== I18N & Settings ============================= */

    function addLang(dict) {
        if (!dict) return;
        for (var k in dict) {
            if (Object.prototype.hasOwnProperty.call(dict, k) && isSafeKey(k)) {
                LANG[k] = dict[k];
            }
        }
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Lang && Lampa.Lang.add) {
                Lampa.Lang.add(dict);
            }
        } catch (e) {}
    }

    function getLampaLang() {
        var l = 'ru';
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Storage && Lampa.Storage.get) {
                l = Lampa.Storage.get('language', 'ru') || 'ru';
            }
        } catch (e) {}
        l = String(l).toLowerCase().slice(0, 2);
        if (l === 'ua') l = 'uk';
        if (l === 'ru' || l === 'uk' || l === 'en' || l === 'be') return l;
        return 'en';
    }

    function tr(key, fb) {
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Lang && Lampa.Lang.translate) {
                var v = Lampa.Lang.translate(key);
                if (v && v !== key) return v;
            }
        } catch (e) {}
        var entry = LANG[key];
        if (entry) {
            var code = getLampaLang();
            if (entry[code]) return entry[code];
            if (entry.ru) return entry.ru;
        }
        return fb !== undefined ? fb : key;
    }

    function getSetting(key, def) {
        var v = null;
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Storage && Lampa.Storage.get) {
                v = Lampa.Storage.get(key, null);
            } else if (typeof localStorage !== 'undefined') {
                v = localStorage.getItem(key);
            }
        } catch (e) {
            v = null;
        }
        if (v === null || v === undefined || v === '') return def;
        return v;
    }

    function isSettingBool(key, def) {
        var v = getSetting(key, def);
        if (v === false || v === 'false' || v === 0 || v === '0') return false;
        if (v === true || v === 'true' || v === 1 || v === '1') return true;
        return Boolean(def);
    }

    function isTvOrAndroid() {
        try {
            if (typeof window !== 'undefined' && (window.AndroidJS || window.Android)) return true;
            if (typeof Lampa !== 'undefined' && Lampa.Platform && Lampa.Platform.is) {
                if (Lampa.Platform.is('android') || Lampa.Platform.is('webos') || Lampa.Platform.is('tizen')) return true;
                if (typeof Lampa.Platform.tv === 'function' && Lampa.Platform.tv()) return true;
            }
        } catch (e) {}
        try {
            var ua = (typeof navigator !== 'undefined' && navigator.userAgent ? navigator.userAgent : '').toLowerCase();
            if (ua.indexOf('android') >= 0 || ua.indexOf('webos') >= 0 || ua.indexOf('web0s') >= 0 ||
                ua.indexOf('tizen') >= 0 || ua.indexOf('smart-tv') >= 0 || ua.indexOf('smarttv') >= 0 ||
                ua.indexOf('netcast') >= 0) return true;
        } catch (e2) {}
        return false;
    }

    function isLegacyTv() {
        var ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
        if (/Web0S|webOS|NetCast|Tizen|SMART-TV/i.test(ua)) return true;
        var m = ua.match(/Chrome\/(\d+)/);
        if (m && parseInt(m[1], 10) < 65) return true;
        if (ua.indexOf('Chrome') === -1) {
            var w = ua.match(/AppleWebKit\/(\d+)/);
            if (w && parseInt(w[1], 10) < 538) return true;
        }
        return false;
    }

    function getEffectiveCodecMode() {
        var mode = String(getSetting('aifilmflix_codec_mode', 'auto')).toLowerCase();
        if (mode === 'compat' || mode === 'all') return mode;
        return isLegacyTv() ? 'compat' : 'all';
    }

    function getMaxHeightLimit() {
        var q = String(getSetting('aifilmflix_max_quality', 'auto'));
        if (q === '2160' || q === '1080' || q === '720' || q === '360') return parseInt(q, 10);
        return isLegacyTv() ? 720 : 2160;
    }

    function getEffectivePosterQuality(isHero) {
        var q = String(getSetting('aifilmflix_poster_quality', 'auto')).toLowerCase();
        if (q === 'mqdefault' || q === 'hqdefault') return q;
        if (isHero) return 'hqdefault';
        return isLegacyTv() ? 'mqdefault' : 'hqdefault';
    }

    function getMaxCardsPerRow() {
        var raw = String(getSetting('aifilmflix_max_cards_row', 'auto')).toLowerCase();
        if (raw === 'auto' || !raw) return isLegacyTv() ? 12 : 15;
        var n = toInt(raw, isLegacyTv() ? 12 : 15);
        if (n < 4) n = 4;
        if (n > 20) n = 20;
        return n;
    }

    function isInnerPlayer() {
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Storage && Lampa.Storage.get) {
                var isAnd = false;
                try {
                    if (Lampa.Platform && Lampa.Platform.is && Lampa.Platform.is('android')) isAnd = true;
                } catch (e1) {}
                if (isAnd) {
                    var pa = Lampa.Storage.get('player_android', '');
                    if (pa) return pa === 'inner';
                }
                var p = Lampa.Storage.get('player', 'inner');
                return !p || p === 'inner';
            }
        } catch (e) {}
        return true;
    }

    /* =========================== URL & Security ============================= */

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

    function isPrivateIpv4Octets(a, b) {
        if (a === 0 || a === 10 || a === 127) return true;
        if (a === 169 && b === 254) return true;
        if (a === 172 && b >= 16 && b <= 31) return true;
        if (a === 192 && b === 168) return true;
        return false;
    }

    function parseIpv4Part(part) {
        if (!part || typeof part !== 'string') return NaN;
        if (/^0x[0-9a-f]+$/i.test(part)) return parseInt(part, 16);
        if (/^0[0-7]+$/.test(part)) return parseInt(part, 8);
        if (/^\d+$/.test(part)) return parseInt(part, 10);
        return NaN;
    }

    function isPrivateOrLocalHost(host) {
        if (!host || typeof host !== 'string') return false;
        var h = trimStr(host).toLowerCase();
        if (!h) return false;
        if (h.charAt(0) === '[' && h.charAt(h.length - 1) === ']') {
            h = h.slice(1, h.length - 1);
        }
        while (h.length > 0 && h.charAt(h.length - 1) === '.') {
            h = h.slice(0, h.length - 1);
        }
        if (!h) return false;

        if (h === 'localhost' ||
            (h.length > 10 && h.slice(h.length - 10) === '.localhost') ||
            (h.length > 6 && h.slice(h.length - 6) === '.local') ||
            (h.length > 9 && h.slice(h.length - 9) === '.internal')) {
            return true;
        }

        if (h.indexOf(':') >= 0) {
            var zoneIdx = h.indexOf('%');
            if (zoneIdx >= 0) h = h.slice(0, zoneIdx);
            if (h === '::1' || h === '::' || h === '0:0:0:0:0:0:0:1' || h === '0:0:0:0:0:0:0:0') return true;
            if (/^(fc|fd)[0-9a-f]{0,2}:/.test(h)) return true;
            if (/^fe[89ab][0-9a-f]:/.test(h)) return true;
            if (/^::ffff:/i.test(h)) {
                var mapped = h.slice(7);
                if (mapped.indexOf('.') >= 0) return isPrivateOrLocalHost(mapped);
                var mHex = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
                if (mHex) {
                    var hi = parseInt(mHex[1], 16);
                    return isPrivateIpv4Octets((hi >> 8) & 255, hi & 255);
                }
            }
            return false;
        }

        var parts = h.split('.');
        if (parts.length === 1) {
            var single = parseIpv4Part(parts[0]);
            if (!isNaN(single) && single >= 0 && single <= 0xFFFFFFFF) {
                var sa = (single >>> 24) & 255;
                var sb = (single >>> 16) & 255;
                return isPrivateIpv4Octets(sa, sb);
            }
            return false;
        }

        if (parts.length >= 2 && parts.length <= 4) {
            var nums = [];
            var allNum = true;
            for (var i = 0; i < parts.length; i++) {
                var nv = parseIpv4Part(parts[i]);
                if (isNaN(nv) || nv < 0) {
                    allNum = false;
                    break;
                }
                nums.push(nv);
            }
            if (allNum) {
                var a = 0, b = 0, valid = false;
                if (nums.length === 4 && nums[0] <= 255 && nums[1] <= 255 && nums[2] <= 255 && nums[3] <= 255) {
                    a = nums[0]; b = nums[1]; valid = true;
                } else if (nums.length === 3 && nums[0] <= 255 && nums[1] <= 255 && nums[2] <= 0xFFFF) {
                    a = nums[0]; b = nums[1]; valid = true;
                } else if (nums.length === 2 && nums[0] <= 255 && nums[1] <= 0xFFFFFF) {
                    a = nums[0]; b = (nums[1] >>> 16) & 255; valid = true;
                }
                if (valid) return isPrivateIpv4Octets(a, b);
            }
        }
        return false;
    }

    function isValidHttpUrl(url) {
        if (!url || typeof url !== 'string') return '';
        var s = trimStr(url).replace(/[\u0000-\u001F\u007F]/g, '');
        if (!s || s.length > 2048) return '';
        if (s.indexOf('//') === 0) s = 'https:' + s;
        if (s.indexOf('http://') !== 0 && s.indexOf('https://') !== 0) return '';
        return s;
    }

    function urlHost(url) {
        if (!url) return '';
        var s = String(url);
        var i = s.indexOf('://');
        if (i < 0) return '';
        var scheme = s.slice(0, i).toLowerCase();
        if (scheme !== 'http' && scheme !== 'https') return '';
        var rest = s.slice(i + 3);
        var slash = rest.indexOf('/');
        var host = slash >= 0 ? rest.slice(0, slash) : rest;
        var q = host.indexOf('?');
        if (q >= 0) host = host.slice(0, q);
        var h = host.indexOf('#');
        if (h >= 0) host = host.slice(0, h);
        var at = host.indexOf('@');
        if (at >= 0) host = host.slice(at + 1);
        if (host.charAt(0) === '[') {
            var closeBr = host.indexOf(']');
            if (closeBr >= 0) host = host.slice(0, closeBr + 1);
        } else {
            var colon = host.indexOf(':');
            if (colon >= 0) host = host.slice(0, colon);
        }
        return host.toLowerCase();
    }

    function isAllowedHost(url) {
        var host = urlHost(url);
        if (!host) return false;
        if (isPrivateOrLocalHost(host)) return false;
        for (var i = 0; i < ALLOWED_HOSTS.length; i++) {
            var d = ALLOWED_HOSTS[i];
            if (host === d) return true;
            if (host.length > d.length + 1 && host.slice(host.length - d.length - 1) === '.' + d) return true;
        }
        return false;
    }

    function safeHttpUrl(url) {
        if (!url || typeof url !== 'string') return '';
        var u = trimStr(url).replace(/[\u0000-\u001F\u007F]/g, '');
        if (!u || u.length > 2048) return '';
        if (u.charAt(0) === '/' && u.charAt(1) !== '/') {
            u = AIFILMFLIX_BASE + u;
        } else if (u.indexOf('//') === 0) {
            u = 'https:' + u;
        }
        if (u.indexOf('http://') !== 0 && u.indexOf('https://') !== 0) return '';
        return isAllowedHost(u) ? u : '';
    }

    function resolveUrl(base, href) {
        if (!href) return '';
        href = trimStr(href);
        if (href.indexOf('http://') === 0 || href.indexOf('https://') === 0 || href.indexOf('//') === 0) {
            return safeHttpUrl(href);
        }
        if (href.charAt(0) === '/') {
            return safeHttpUrl(base + href);
        }
        return safeHttpUrl(base + '/' + href);
    }

    function needsProxy(url) {
        if (!url) return false;
        var lower = String(url).toLowerCase();
        for (var i = 0; i < PROXY_REQUIRED_HOSTS.length; i++) {
            if (lower.indexOf(PROXY_REQUIRED_HOSTS[i]) >= 0) return true;
        }
        if (lower.indexOf('/search-index.json') >= 0) return true;
        return false;
    }

    /* =========================== Network & Cache ============================ */

    function cacheResponse(key, data, ttlMs) {
        if (!key) return;
        var now = nowMs();
        for (var i = 0; i < netCache.length; i++) {
            if (netCache[i].key === key) {
                netCache.splice(i, 1);
                break;
            }
        }
        netCache.push({
            key: key,
            data: data,
            expire: now + (ttlMs || NET_CACHE_TTL)
        });
        while (netCache.length > NET_CACHE_MAX) netCache.shift();
    }

    function getCachedResponse(key) {
        if (!key) return null;
        var now = nowMs();
        for (var i = 0; i < netCache.length; i++) {
            var e = netCache[i];
            if (e.key === key) {
                if (e.expire > now) return e.data;
                netCache.splice(i, 1);
                return null;
            }
        }
        return null;
    }

    function removeActiveNet(net) {
        for (var i = 0; i < activeNets.length; i++) {
            if (activeNets[i] === net) {
                activeNets.splice(i, 1);
                return;
            }
        }
    }

    function clearNetCache() {
        netCache.length = 0;
        searchPoolCache = null;
        searchPoolExpire = 0;
        for (var i = 0; i < activeNets.length; i++) {
            try {
                if (activeNets[i] && typeof activeNets[i].clear === 'function') activeNets[i].clear();
                else if (activeNets[i] && typeof activeNets[i].abort === 'function') activeNets[i].abort();
            } catch (e) {}
        }
        activeNets.length = 0;
    }

    /**
     * Performs an XMLHttpRequest supporting both GET and POST with body and headers.
     * @param {string} url
     * @param {Object} opts
     * @param {function(Error|null, string):void} callback
     */
    function xhrRequest(url, opts, callback) {
        opts = opts || {};
        callback = typeof callback === 'function' ? callback : noop;
        var xhr;
        try {
            xhr = new XMLHttpRequest();
        } catch (e0) {
            callback(e0, '');
            return null;
        }

        var method = String(opts.method || 'GET').toUpperCase();
        var headers = opts.headers || {};
        var body = (method === 'POST' && opts.body !== undefined && opts.body !== null) ? opts.body : null;
        var timeoutMs = opts.timeout || AIFILMFLIX_TIMEOUT;

        var done = false;
        var timer = setTimeout(function () {
            if (done) return;
            done = true;
            removeActiveNet(xhr);
            try { xhr.abort(); } catch (e1) {}
            callback(new Error('timeout'), '');
        }, timeoutMs);

        activeNets.push(xhr);

        try {
            xhr.open(method, url, true);
            try { xhr.withCredentials = false; } catch (ewc) {}
        } catch (e2) {
            clearTimeout(timer);
            removeActiveNet(xhr);
            callback(e2, '');
            return null;
        }

        var hasContentType = false;
        for (var k in headers) {
            if (Object.prototype.hasOwnProperty.call(headers, k)) {
                if (k.toLowerCase() === 'content-type') hasContentType = true;
                try { xhr.setRequestHeader(k, headers[k]); } catch (e3) {}
            }
        }
        if (method === 'POST' && body !== null && !hasContentType && !opts.isProxy) {
            try { xhr.setRequestHeader('Content-Type', 'application/json'); } catch (e4) {}
        }

        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4 || done) return;
            done = true;
            clearTimeout(timer);
            removeActiveNet(xhr);
            if (xhr.status >= 200 && xhr.status < 400) {
                callback(null, xhr.responseText || '');
            } else {
                callback(new Error('http_' + xhr.status), xhr.responseText || '');
            }
        };

        try {
            xhr.send(body);
        } catch (e5) {
            clearTimeout(timer);
            removeActiveNet(xhr);
            if (!done) {
                done = true;
                callback(e5, '');
            }
        }
        return xhr;
    }

    function buildProxyUrl(prefix, url) {
        if (!prefix) return url;
        if (prefix.charAt(prefix.length - 1) === '=') {
            return prefix + encodeURIComponent(url);
        }
        if (prefix.indexOf('?') >= 0) {
            return prefix + '&url=' + encodeURIComponent(url);
        }
        if (prefix.charAt(prefix.length - 1) !== '/') prefix += '/';
        return prefix + encodeURIComponent(url);
    }

    function proxyChain(url, opts, callback) {
        opts = opts || {};
        var method = String(opts.method || 'GET').toUpperCase();
        var userProxy = isValidHttpUrl(String(getSetting('aifilmflix_proxy', '') || ''));
        var enabled = isSettingBool('aifilmflix_proxy_enabled', true);

        var chain = [];
        if (userProxy) chain.push(userProxy);
        if (enabled && method !== 'POST') {
            for (var i = 0; i < PROXY_FALLBACKS.length; i++) chain.push(PROXY_FALLBACKS[i]);
        }
        if (!chain.length) {
            callback(new Error(method === 'POST' ? 'no_post_proxy' : 'no_proxy'), '');
            return;
        }

        var idx = 0;
        function tryNext() {
            if (idx >= chain.length) {
                callback(new Error('proxy_chain_failed'), '');
                return;
            }
            var prefix = chain[idx++];
            var proxied = buildProxyUrl(prefix, url);
            var hdrs = method === 'POST' ? (opts.headers || {}) : {};
            xhrRequest(proxied, {
                method: method,
                headers: hdrs,
                body: opts.body,
                timeout: opts.timeout || AIFILMFLIX_TIMEOUT,
                isProxy: method !== 'POST'
            }, function (err, body) {
                if (!err && body) callback(null, body);
                else tryNext();
            });
        }
        tryNext();
    }

    function tvRequest(directUrl, timeoutMs, headers, postBody, deliver, onProxy) {
        try {
            var net = new Lampa.Reguest();
            net.timeout(timeoutMs);
            activeNets.push(net);
            var settled = false;
            net.native(directUrl, function (body) {
                if (settled) return;
                settled = true;
                removeActiveNet(net);
                deliver(null, body);
            }, function (err) {
                if (settled) return;
                settled = true;
                removeActiveNet(net);
                if (onProxy) onProxy(err);
                else deliver(err, '');
            }, postBody, { headers: headers, dataType: 'text' });
            return net;
        } catch (e) {
            removeActiveNet(null);
            if (onProxy) onProxy(e);
            else deliver(e, '');
            return null;
        }
    }

    /**
     * Unified ES5 network request with TV-first native transport and CORS proxy fallback.
     * @param {string} url
     * @param {Object} opts
     * @param {function(Error|null, string):void} callback
     */
    function netRequest(url, opts, callback) {
        opts = opts || {};
        callback = typeof callback === 'function' ? callback : noop;

        var rawUrl = url || '';
        if (!rawUrl) {
            callback(new Error('empty_url'), '');
            return null;
        }

        var cacheKey = opts.cacheKey || null;
        if (cacheKey) {
            var hit = getCachedResponse(cacheKey);
            if (hit !== null) {
                callback(null, hit);
                return null;
            }
        }

        var safe = opts.allowExternal ? isValidHttpUrl(rawUrl) : safeHttpUrl(rawUrl);
        if (!safe) {
            callback(new Error('disallowed_url'), '');
            return null;
        }

        var proxyNeeded = needsProxy(safe);
        var isTv = isTvOrAndroid();
        var headers = opts.headers || {};
        var method = String(opts.method || 'GET').toUpperCase();
        var timeoutMs = opts.timeout || AIFILMFLIX_TIMEOUT;
        var truncate = opts.truncate !== false;
        var maxLen = opts.maxLen || AIFILMFLIX_MAX_HTML;
        var postBody = (method === 'POST') ? (opts.body !== undefined && opts.body !== null ? opts.body : '') : false;

        function deliver(err, body) {
            if (err) {
                callback(err, body || '');
                return;
            }
            var out = (body == null) ? '' : (typeof body === 'string' ? body : JSON.stringify(body));
            if (truncate && out.length > maxLen) out = out.slice(0, maxLen);
            if (cacheKey) cacheResponse(cacheKey, out, opts.ttl || NET_CACHE_TTL);
            callback(null, out);
        }

        function isHttpBlockErr(err) {
            if (!err) return false;
            if (err.status === 429 || err.status === 403) return true;
            var s = String(err.message || err || '');
            return s.indexOf('http_429') !== -1 || s.indexOf('http_403') !== -1;
        }

        function viaProxy(origErr) {
            proxyChain(safe, {
                method: method,
                headers: headers,
                body: opts.body,
                timeout: timeoutMs
            }, function (err, body) {
                if (err && isHttpBlockErr(origErr)) {
                    deliver(origErr, body);
                    return;
                }
                deliver(err, body);
            });
        }

        if (isTv && typeof Lampa !== 'undefined' && Lampa.Reguest) {
            return tvRequest(safe, timeoutMs, headers, postBody, deliver, viaProxy);
        }

        if (proxyNeeded) {
            viaProxy();
            return null;
        }

        return xhrRequest(safe, {
            method: method,
            headers: headers,
            body: opts.body,
            timeout: timeoutMs
        }, function (err, body) {
            if (!err) deliver(null, body);
            else viaProxy(err);
        });
    }

    /* =========================== Card Model & Parsers ======================= */

    function isYtIdValid(id) {
        if (!id || id.length !== 11) return false;
        var i, c;
        for (i = 0; i < 11; i++) {
            c = id.charCodeAt(i);
            if ((c >= 48 && c <= 57) || (c >= 65 && c <= 90) ||
                (c >= 97 && c <= 122) || c === 95 || c === 45) continue;
            return false;
        }
        return true;
    }

    function extractYtId(embed) {
        if (!embed) return '';
        var s = String(embed);
        if (isYtIdValid(s)) return s;
        var idx = s.indexOf('/embed/');
        if (idx >= 0) {
            var id = s.slice(idx + 7, idx + 18);
            if (isYtIdValid(id)) return id;
        }
        idx = s.indexOf('/shorts/');
        if (idx >= 0) {
            var id2 = s.slice(idx + 8, idx + 19);
            if (isYtIdValid(id2)) return id2;
        }
        idx = s.indexOf('/v/');
        if (idx >= 0) {
            var id3 = s.slice(idx + 3, idx + 14);
            if (isYtIdValid(id3)) return id3;
        }
        idx = s.indexOf('youtu.be/');
        if (idx >= 0) {
            var id4 = s.slice(idx + 9, idx + 20);
            if (isYtIdValid(id4)) return id4;
        }
        idx = s.indexOf('v=');
        if (idx >= 0) {
            var id5 = s.slice(idx + 2, idx + 13);
            if (isYtIdValid(id5)) return id5;
        }
        return '';
    }

    function getCardModules() {
        try {
            if (!card_modules && typeof Lampa !== 'undefined' && Lampa.Card && Lampa.Card.module) {
                card_modules = Lampa.Card.module('Card');
            }
        } catch (e) {}
        return card_modules;
    }

    function getCardPoster(item, isHero) {
        item = item || {};
        var ytId = item.ytId || extractYtId(item.poster || item.img || item.embed || item.src || '');
        if (ytId) {
            var q = getEffectivePosterQuality(Boolean(isHero));
            return 'https://i.ytimg.com/vi/' + ytId + '/' + q + '.jpg';
        }
        var src = isHero
            ? (item.posterHq || item.background || item.poster || item.img || '')
            : (item.poster || item.img || item.posterHq || '');
        return safeHttpUrl(src) || src || '';
    }

    /**
     * Normalizes a parsed card object into unified CardItem shape.
     * @param {Object} raw
     * @returns {Object}
     */
    function createCardItem(raw) {
        raw = raw || {};
        var card = {
            id: raw.id || '',
            slug: raw.slug || '',
            url: raw.url || '',
            title: raw.title || '',
            name: raw.title || '',
            creator: raw.creator || '',
            genres: raw.genres || [],
            kind: raw.kind || 'Feature',
            platform: raw.platform || '',
            ytId: raw.ytId || '',
            embed: raw.embed || '',
            src: raw.src || '',
            poster: raw.poster || '',
            posterHq: raw.posterHq || '',
            img: '',
            background: '',
            portrait: raw.portrait === true,
            vertical: raw.vertical === true,
            isSeries: raw.isSeries === true,
            score: raw.score || 0,
            views: raw.views || 0,
            epCount: raw.epCount || 0,
            duration: raw.duration || 0,
            source: HISTORY_SOURCE,
            params: { module: getCardModules() }
        };

        if (card.kind && String(card.kind).toLowerCase() === 'series') card.isSeries = true;
        if (card.epCount > 0) card.isSeries = true;
        if (card.url && card.url.indexOf('/series/') >= 0) card.isSeries = true;

        if (!card.url && card.slug) {
            card.url = AIFILMFLIX_BASE + (card.isSeries ? '/series/' : '/watch/') + card.slug;
        }
        if (!card.id) {
            card.id = card.slug || card.ytId || card.title;
        }

        if (card.kind === 'Vertical') {
            card.vertical = true;
            card.portrait = true;
        }

        if (card.platform === 'youtube' && card.ytId) {
            card.src = 'https://www.youtube.com/embed/' + card.ytId;
            var pq = getEffectivePosterQuality(false);
            card.poster = 'https://i.ytimg.com/vi/' + card.ytId + '/' + pq + '.jpg';
            card.posterHq = 'https://i.ytimg.com/vi/' + card.ytId + '/hqdefault.jpg';
        } else {
            if (!card.src && card.embed) card.src = card.embed;
            if (card.poster) card.poster = safeHttpUrl(card.poster) || card.poster;
            if (!card.posterHq) card.posterHq = card.poster;
        }

        card.img = card.poster;
        card.background = card.posterHq || card.poster;
        return card;
    }

    function filterCards(list, showVertical) {
        if (!list || !list.length) return [];
        var hidden = isSettingBool('aifilmflix_vertical_hidden', true);
        if (showVertical === true) hidden = false;
        if (!hidden) return list;

        var out = [], i, c;
        for (i = 0; i < list.length; i++) {
            c = list[i];
            if (!c) continue;
            if (c.vertical === true || c.kind === 'Vertical' || c.portrait === true) continue;
            out.push(c);
        }
        return out;
    }

    function getAttr(segment, name) {
        if (!segment) return '';
        var key = ' ' + name + '=';
        var idx = segment.indexOf(key);
        if (idx < 0) {
            key = '\t' + name + '=';
            idx = segment.indexOf(key);
            if (idx < 0) {
                key = '\n' + name + '=';
                idx = segment.indexOf(key);
                if (idx < 0) return '';
            }
        }
        var p = idx + key.length;
        if (p >= segment.length) return '';
        var quote = segment.charAt(p);
        var end;
        if (quote === '"' || quote === "'") {
            end = segment.indexOf(quote, p + 1);
            if (end < 0) return '';
            return segment.slice(p + 1, end);
        }
        end = segment.indexOf(' ', p);
        if (end < 0) end = segment.indexOf('>', p);
        if (end < 0) end = segment.length;
        return segment.slice(p, end);
    }

    function hasAttr(segment, name) {
        if (!segment || !name) return false;
        var v = getAttr(segment, name);
        if (v === 'true' || v === '1') return true;
        if (v === 'false' || v === '0') return false;
        if (v !== '') return true;
        var openEnd = segment.indexOf('>');
        var head = openEnd >= 0 ? segment.slice(0, openEnd) : segment;
        var norm = ' ' + head.replace(/[\t\n\r]/g, ' ') + ' ';
        return norm.indexOf(' ' + name + ' ') >= 0;
    }

    function findTagContent(block, tagName) {
        if (!block || !tagName) return '';
        var s = block.indexOf('<' + tagName);
        if (s < 0) return '';
        var gt = block.indexOf('>', s);
        if (gt < 0) return '';
        var close = block.indexOf('</' + tagName + '>', gt + 1);
        if (close < 0) return '';
        return trimStr(decodeHtml(stripTags(block.slice(gt + 1, close))));
    }

    function findClassContent(block, cls) {
        if (!block) return '';
        var pos = 0, guard = 0;
        while (guard < 64) {
            guard++;
            var cIdx = block.indexOf('class=', pos);
            if (cIdx < 0) return '';
            var vStart = cIdx + 6;
            if (vStart >= block.length) return '';
            var q = block.charAt(vStart);
            var valStart, valEnd;
            if (q === '"' || q === "'") {
                valStart = vStart + 1;
                valEnd = block.indexOf(q, valStart);
                if (valEnd < 0) return '';
            } else {
                valStart = vStart;
                valEnd = block.indexOf(' ', valStart);
                if (valEnd < 0) valEnd = block.indexOf('>', valStart);
                if (valEnd < 0) return '';
            }
            var val = block.slice(valStart, valEnd);
            var matched = (val === cls) || ((' ' + val + ' ').indexOf(' ' + cls + ' ') >= 0);
            if (matched) {
                var gt = block.indexOf('>', valEnd);
                if (gt < 0) return '';
                var lt = block.indexOf('<', gt + 1);
                if (lt < 0) return decodeHtml(block.slice(gt + 1));
                return decodeHtml(block.slice(gt + 1, lt));
            }
            pos = valEnd + 1;
        }
        return '';
    }

    function parseCardBlock(block) {
        if (!block || block.length < 20) return null;
        if (getAttr(block, 'data-tools')) return null;
        if (getAttr(block, 'data-ai') === 'true') return null;

        var raw = {};
        raw.url = decodeHtml(getAttr(block, 'href'));
        if (raw.url && raw.url.indexOf('http') !== 0 && raw.url.charAt(0) === '/') {
            raw.url = AIFILMFLIX_BASE + raw.url;
        }

        raw.slug = decodeHtml(getAttr(block, 'data-slug'));
        if (!raw.slug && raw.url) {
            var wi = raw.url.indexOf('/watch/');
            var pLen = 7;
            if (wi < 0) {
                wi = raw.url.indexOf('/series/');
                pLen = 8;
            }
            if (wi >= 0) {
                var s = raw.url.slice(wi + pLen);
                var q = s.indexOf('?');
                if (q >= 0) s = s.slice(0, q);
                var h = s.indexOf('#');
                if (h >= 0) s = s.slice(0, h);
                raw.slug = s;
            }
        }

        raw.title = decodeHtml(getAttr(block, 'data-title'));
        raw.creator = decodeHtml(getAttr(block, 'data-creator'));
        raw.platform = decodeHtml(getAttr(block, 'data-platform'));
        raw.embed = decodeHtml(getAttr(block, 'data-embed'));
        raw.kind = decodeHtml(getAttr(block, 'data-kind'));
        raw.genres = splitGenres(getAttr(block, 'data-genres'));
        raw.portrait = hasAttr(block, 'data-portrait') || block.slice(0, 120).indexOf('card-tall') >= 0;
        raw.vertical = hasAttr(block, 'data-vertical') || block.slice(0, 120).indexOf('card-tall') >= 0;

        var ytId = getAttr(block, 'data-ytid');
        if (!ytId && raw.embed) ytId = extractYtId(raw.embed);
        raw.ytId = ytId || '';

        var badge = findClassContent(block, 'badge');
        if (badge) raw.kind = raw.kind || badge;

        var ep = findClassContent(block, 'ep-count');
        if (ep) raw.epCount = toInt(ep, 0);

        var score = findClassContent(block, 'score');
        if (score) raw.score = toFloat(score, 0);

        var titleEl = findClassContent(block, 'card-title');
        if (!raw.title && titleEl) raw.title = titleEl;

        var metaEl = findClassContent(block, 'card-meta');
        if (!raw.creator && metaEl) raw.creator = metaEl;

        var viewsEl = findClassContent(block, 'card-views');
        if (viewsEl) raw.views = viewsEl;

        var durAttr = getAttr(block, 'data-duration');
        if (durAttr) raw.duration = toInt(durAttr, 0);

        var imgIdx = block.indexOf('<img');
        if (imgIdx >= 0) {
            var imgEnd = block.indexOf('>', imgIdx);
            if (imgEnd > imgIdx) {
                var imgTag = block.slice(imgIdx, imgEnd);
                var src = getAttr(imgTag, 'src') || getAttr(imgTag, 'data-src') || getAttr(imgTag, 'data-lazy');
                if (src) raw.poster = decodeHtml(src);
            }
        }

        if (!raw.title && !raw.slug) return null;
        return createCardItem(raw);
    }

    function extractCards(htmlSegment, limit, showVertical) {
        var out = [];
        if (!htmlSegment) return out;
        var html = htmlSegment.length > AIFILMFLIX_MAX_HTML ? htmlSegment.slice(0, AIFILMFLIX_MAX_HTML) : htmlSegment;
        limit = limit || 15;
        var needle = '<a class="card';
        var hardCap = limit * 3;
        var pos = 0, guard = 0, start, openEnd, closeEnd, block, card;

        while (out.length < hardCap && guard < hardCap * 4) {
            guard++;
            start = html.indexOf(needle, pos);
            if (start < 0) break;
            openEnd = html.indexOf('>', start);
            if (openEnd < 0) break;
            closeEnd = html.indexOf('</a>', openEnd + 1);
            if (closeEnd < 0) break;
            block = html.slice(start, closeEnd + 4);
            pos = closeEnd + 4;
            card = parseCardBlock(block);
            if (card) out.push(card);
        }

        var filtered = filterCards(out, showVertical);
        if (filtered.length > limit) filtered = filtered.slice(0, limit);
        return filtered;
    }

    function isToolsOrExcludedSection(section) {
        if (!section) return true;
        var gt = section.indexOf('>');
        var openTag = (gt >= 0 ? section.slice(0, gt + 1) : section.slice(0, 240)).toLowerCase();
        var mw = 'ma' + 'de';
        if (openTag.indexOf(mw + '-with') >= 0) return true;
        if (openTag.indexOf(mw + ' with') >= 0) return true;
        if (openTag.indexOf('data-tools') >= 0) return true;
        return false;
    }

    function extractSectionTitle(section) {
        var h2s = section.indexOf('<h2');
        if (h2s < 0) return '';
        var gt = section.indexOf('>', h2s);
        if (gt < 0) return '';
        var end = section.indexOf('</h2>', gt + 1);
        if (end < 0) return '';
        var t = trimStr(decodeHtml(stripTags(section.slice(gt + 1, end))));
        return t.replace(/\s*[›»]\s*$/, '');
    }

    function extractPageH1(doc) {
        var h1s = doc.indexOf('<h1');
        if (h1s < 0) return '';
        var gt = doc.indexOf('>', h1s);
        if (gt < 0) return '';
        var end = doc.indexOf('</h1>', gt + 1);
        if (end < 0) return '';
        return trimStr(decodeHtml(stripTags(doc.slice(gt + 1, end))));
    }

    function extractMoreLink(section) {
        var idx = section.indexOf('class="see-all');
        if (idx < 0) idx = section.indexOf("class='see-all");
        if (idx < 0) idx = section.indexOf('class="more');
        if (idx < 0) idx = section.indexOf("class='more");
        var tag = '';
        if (idx >= 0) {
            var aStart = section.lastIndexOf('<a', idx);
            var aEnd = section.indexOf('>', idx);
            if (aStart >= 0 && aEnd >= 0) tag = section.slice(aStart, aEnd + 1);
        } else {
            var h2s = section.indexOf('<h2');
            var h2e = h2s >= 0 ? section.indexOf('</h2>', h2s) : -1;
            if (h2s >= 0 && h2e > h2s) {
                var h2a = section.indexOf('<a', h2s);
                var h2ae = h2a >= 0 && h2a < h2e ? section.indexOf('>', h2a) : -1;
                if (h2a >= 0 && h2ae > h2a) tag = section.slice(h2a, h2ae + 1);
            }
        }
        if (!tag) return '';
        var href = getAttr(tag, 'href');
        if (!href) return '';
        var mw = 'ma' + 'de';
        if (href.indexOf(mw + '-with') >= 0 || href.indexOf('tools') >= 0 || href.indexOf('ai-') >= 0) return '';
        return resolveUrl(AIFILMFLIX_BASE, href);
    }

    /**
     * Parses home page HTML into shelves using linear indexOf scanning.
     * @param {string} html
     * @param {number} maxPerRow
     * @param {boolean} showVertical
     * @returns {Array<Object>}
     */
    function parseHome(html, maxPerRow, showVertical) {
        var rows = [];
        if (!html) return rows;
        var doc = html.length > AIFILMFLIX_MAX_HTML ? html.slice(0, AIFILMFLIX_MAX_HTML) : html;
        maxPerRow = maxPerRow || getMaxCardsPerRow();
        var maxRows = 8;
        var needle = '<section class="row';
        var pos = 0, guard = 0, start, secEnd, section, title, more, cards, lowerTitle;
        var mw = 'ma' + 'de';

        while (rows.length < maxRows && guard < maxRows * 4) {
            guard++;
            start = doc.indexOf(needle, pos);
            if (start < 0) break;
            secEnd = doc.indexOf('</section>', start);
            if (secEnd < 0) secEnd = doc.length;
            section = doc.slice(start, secEnd);
            pos = secEnd + 10;

            if (isToolsOrExcludedSection(section)) continue;

            title = extractSectionTitle(section);
            if (title) {
                lowerTitle = title.toLowerCase();
                if (lowerTitle.indexOf(mw + ' with') >= 0 || lowerTitle.indexOf(mw + '-with') >= 0) continue;
                if (showVertical !== true && isSettingBool('aifilmflix_vertical_hidden', true) && lowerTitle.indexOf('vertical') >= 0) continue;
            }
            if (!title) title = tr('aif_featured', 'Featured');

            more = extractMoreLink(section);
            cards = extractCards(section, maxPerRow, showVertical);
            if (!cards.length) continue;

            rows.push({ title: title, more: more, cards: cards });
        }
        return rows;
    }

    /**
     * Parses genre/new/series/creator listing HTML with offset pagination.
     * @param {string} html
     * @param {string} slug
     * @param {number} offset
     * @param {number} limit
     * @param {boolean} showVertical
     * @returns {Object}
     */
    function parseGenre(html, slug, offset, limit, showVertical) {
        var out = {
            slug: slug || '',
            title: '',
            cards: [],
            hasMore: false,
            offset: offset || 0,
            limit: limit || 20
        };
        if (!html) return out;
        var doc = html.length > AIFILMFLIX_MAX_HTML ? html.slice(0, AIFILMFLIX_MAX_HTML) : html;
        out.title = extractPageH1(doc) || extractSectionTitle(doc) || '';

        var off = Math.max(0, offset || 0);
        limit = limit || 20;

        var needle = '<a class="card';
        var pos = 0, skipped = 0, guard = 0;
        var hardCap = off + limit * 3 + 20;
        var start, openEnd, closeEnd, block, card;

        while (guard < hardCap * 4) {
            guard++;
            start = doc.indexOf(needle, pos);
            if (start < 0) break;
            openEnd = doc.indexOf('>', start);
            if (openEnd < 0) break;
            closeEnd = doc.indexOf('</a>', openEnd + 1);
            if (closeEnd < 0) break;

            if (skipped < off) {
                skipped++;
                pos = closeEnd + 4;
                continue;
            }

            block = doc.slice(start, closeEnd + 4);
            pos = closeEnd + 4;
            card = parseCardBlock(block);
            if (card) {
                out.cards.push(card);
                if (out.cards.length >= limit * 2) break;
            }
        }

        out.cards = filterCards(out.cards, showVertical);
        if (out.cards.length > limit) out.cards = out.cards.slice(0, limit);

        if (out.cards.length > 0 && doc.indexOf(needle, pos) >= 0) {
            out.hasMore = true;
        }
        return out;
    }

    function normalizeEpisode(raw, idx, slug) {
        raw = raw || {};
        var ytId = raw.ytId || (raw.platform === 'youtube' ? (raw.id || extractYtId(raw.embed || raw.src || '')) : extractYtId(raw.embed || ''));
        var ep = {
            i: idx,
            slug: slug || '',
            title: raw.title || '',
            ep: toInt(raw.ep, idx + 1),
            platform: raw.platform || (ytId ? 'youtube' : ''),
            id: raw.id || ytId || '',
            ytId: ytId || '',
            embed: raw.embed || '',
            src: raw.src || '',
            poster: raw.poster || '',
            genres: raw.genres || [],
            creator: raw.creator || ''
        };
        if (ep.platform === 'youtube' && ep.ytId) {
            ep.src = 'https://www.youtube.com/embed/' + ep.ytId;
            if (!ep.poster) {
                ep.poster = 'https://i.ytimg.com/vi/' + ep.ytId + '/' + getEffectivePosterQuality(false) + '.jpg';
            }
        } else if (!ep.src && ep.embed) {
            ep.src = ep.embed;
        }
        return ep;
    }

    /**
     * Parses series page JSON (<script class="series-data">) and metadata.
     * @param {string} html
     * @param {string} slug
     * @returns {Object}
     */
    function parseSeries(html, slug) {
        var out = {
            slug: slug || '',
            title: '',
            description: '',
            score: 0,
            episodes: []
        };
        if (!html) return out;
        var doc = html.length > AIFILMFLIX_MAX_HTML ? html.slice(0, AIFILMFLIX_MAX_HTML) : html;
        var pos = 0, guard = 0, sIdx, sEnd, tagStr, closeIdx, jsonStr, data, i, rawEps;

        while (guard < 256) {
            guard++;
            sIdx = doc.indexOf('<script', pos);
            if (sIdx < 0) break;
            sEnd = doc.indexOf('>', sIdx);
            if (sEnd < 0) break;
            tagStr = doc.slice(sIdx, sEnd);
            if (tagStr.indexOf('series-data') >= 0) {
                closeIdx = doc.indexOf('</script>', sEnd + 1);
                if (closeIdx < 0) break;
                jsonStr = doc.slice(sEnd + 1, closeIdx);
                data = safeJsonParse(jsonStr, null);
                if (data) {
                    if (Object.prototype.toString.call(data) === '[object Array]') {
                        rawEps = data;
                    } else {
                        if (data.title) out.title = data.title;
                        if (data.description) out.description = data.description;
                        if (data.score) out.score = toFloat(data.score, 0);
                        rawEps = data.episodes || data.ep || data.items || [];
                    }
                    if (rawEps && rawEps.length) {
                        for (i = 0; i < rawEps.length; i++) {
                            out.episodes.push(normalizeEpisode(rawEps[i], i, slug));
                        }
                    }
                }
                break;
            }
            pos = sEnd + 1;
        }

        if (!out.description) {
            var d = findClassContent(doc, 'desc');
            if (d) out.description = d;
        }
        if (!out.score) {
            var sl = findClassContent(doc, 'score-line');
            if (sl) {
                var n = toFloat(sl, 0);
                if (n) out.score = n;
            }
        }
        if (!out.title) {
            out.title = extractPageH1(doc);
        }
        return out;
    }

    function findClassStart(block, cls) {
        if (!block) return -1;
        var pos = 0, guard = 0;
        while (guard < 256) {
            guard++;
            var cIdx = block.indexOf('class=', pos);
            if (cIdx < 0) return -1;
            var vStart = cIdx + 6;
            if (vStart >= block.length) return -1;
            var q = block.charAt(vStart);
            var valStart, valEnd;
            if (q === '"' || q === "'") {
                valStart = vStart + 1;
                valEnd = block.indexOf(q, valStart);
                if (valEnd < 0) return -1;
            } else {
                valStart = vStart;
                valEnd = block.indexOf(' ', valStart);
                if (valEnd < 0) valEnd = block.indexOf('>', valStart);
                if (valEnd < 0) return -1;
            }
            var val = block.slice(valStart, valEnd);
            if (val === cls || (' ' + val + ' ').indexOf(' ' + cls + ' ') >= 0) return cIdx;
            pos = valEnd + 1;
        }
        return -1;
    }

    /**
     * Parses watch page HTML player data and metadata.
     * @param {string} html
     * @param {string} slug
     * @returns {Object}
     */
    function parseWatch(html, slug) {
        var out = {
            slug: slug || '',
            platform: '',
            ytId: '',
            vimeoId: '',
            embed: '',
            src: '',
            poster: '',
            title: '',
            genres: [],
            creator: '',
            eyebrow: '',
            stats: '',
            score: 0,
            description: ''
        };
        if (!html) return out;
        var doc = html.length > AIFILMFLIX_MAX_HTML ? html.slice(0, AIFILMFLIX_MAX_HTML) : html;

        var classIdx = findClassStart(doc, 'player');
        if (classIdx >= 0) {
            var tagStart = doc.lastIndexOf('<', classIdx);
            if (tagStart < 0) tagStart = 0;
            var tagEnd = doc.indexOf('>', classIdx);
            if (tagEnd > classIdx) {
                var tag = doc.slice(tagStart, tagEnd + 1);
                out.platform = decodeHtml(getAttr(tag, 'data-platform'));
                out.embed = decodeHtml(getAttr(tag, 'data-embed'));
                out.src = decodeHtml(getAttr(tag, 'data-src'));
                out.poster = decodeHtml(getAttr(tag, 'data-poster'));
                out.title = decodeHtml(getAttr(tag, 'data-title'));
                var cslug = decodeHtml(getAttr(tag, 'data-slug'));
                if (cslug) out.slug = cslug;
                out.creator = decodeHtml(getAttr(tag, 'data-creator'));
                var g = getAttr(tag, 'data-genres');
                if (g) out.genres = splitGenres(g);

                var yt = getAttr(tag, 'data-ytid');
                if (!yt && out.embed) yt = extractYtId(out.embed);
                if (!yt && out.src) yt = extractYtId(out.src);
                if (yt) {
                    out.ytId = yt;
                    if (out.platform === 'youtube' || !out.platform) {
                        out.platform = 'youtube';
                        out.src = 'https://www.youtube.com/embed/' + yt;
                        if (!out.poster) {
                            out.poster = 'https://i.ytimg.com/vi/' + yt + '/' + getEffectivePosterQuality(true) + '.jpg';
                        }
                    }
                }
                if (out.platform === 'vimeo') {
                    out.vimeoId = vimeoIdOf(out.embed || out.src);
                }
                if (!out.src && out.embed) out.src = out.embed;
            }
        }

        out.eyebrow = findClassContent(doc, 'eyebrow');
        out.stats = findClassContent(doc, 'stats-line');
        var scoreStr = findClassContent(doc, 'score-line');
        if (scoreStr) {
            var n = toFloat(scoreStr, 0);
            if (n) out.score = n;
        }
        out.description = findClassContent(doc, 'desc');
        if (!out.title) out.title = extractPageH1(doc);

        return out;
    }

    function parseCreatorBlock(block) {
        if (!block) return null;
        var url = getAttr(block, 'href');
        var slug = getAttr(block, 'data-slug');
        if (!slug && url) {
            var ci = url.indexOf('/creators/');
            var pLen = 10;
            if (ci < 0) {
                ci = url.indexOf('/creator/');
                pLen = 9;
            }
            if (ci >= 0) {
                slug = url.slice(ci + pLen);
                var q = slug.indexOf('?');
                if (q >= 0) slug = slug.slice(0, q);
                var h = slug.indexOf('#');
                if (h >= 0) slug = slug.slice(0, h);
            }
        }
        var name = decodeHtml(getAttr(block, 'data-name')) || findClassContent(block, 'creator-name') || findTagContent(block, 'strong');
        if (!name) {
            var first = block.indexOf('>');
            if (first >= 0) {
                var lt = block.indexOf('<', first + 1);
                if (lt > first) name = trimStr(decodeHtml(stripTags(block.slice(first + 1, lt))));
            }
        }
        var avatar = getAttr(block, 'data-avatar');
        if (!avatar) {
            var imgIdx = block.indexOf('<img');
            if (imgIdx >= 0) {
                var imgEnd = block.indexOf('>', imgIdx);
                if (imgEnd > imgIdx) {
                    var imgTag = block.slice(imgIdx, imgEnd);
                    avatar = getAttr(imgTag, 'src') || getAttr(imgTag, 'data-src');
                }
            }
        }
        var count = findClassContent(block, 'creator-count') || findTagContent(block, 'em');
        if (!name && !slug) return null;
        return {
            slug: slug || '',
            url: resolveUrl(AIFILMFLIX_BASE, url),
            name: name || slug || '',
            title: name || slug || '',
            avatar: avatar ? decodeHtml(avatar) : '',
            poster: avatar ? (safeHttpUrl(decodeHtml(avatar)) || '') : '',
            count: count || ''
        };
    }

    /**
     * Parses creators directory HTML into creator items.
     * @param {string} html
     * @param {number} offset
     * @param {number} limit
     * @returns {Array<Object>}
     */
    function parseCreators(html, offset, limit) {
        var out = [];
        if (!html) return out;
        var doc = html.length > AIFILMFLIX_MAX_HTML ? html.slice(0, AIFILMFLIX_MAX_HTML) : html;
        var off = Math.max(0, offset || 0);
        limit = limit || 20;

        var needle = '<a class="creator-tile';
        var pos = 0, skipped = 0, guard = 0;
        var hardCap = off + limit * 3 + 20;
        var start, openEnd, closeEnd, block, creator;

        while (guard < hardCap * 4 && out.length < limit) {
            guard++;
            start = doc.indexOf(needle, pos);
            if (start < 0) break;
            openEnd = doc.indexOf('>', start);
            if (openEnd < 0) break;
            closeEnd = doc.indexOf('</a>', openEnd + 1);
            if (closeEnd < 0) break;

            if (skipped < off) {
                skipped++;
                pos = closeEnd + 4;
                continue;
            }
            block = doc.slice(start, closeEnd + 4);
            pos = closeEnd + 4;
            creator = parseCreatorBlock(block);
            if (creator) out.push(creator);
        }
        return out;
    }

    /* =========================== Search Engine ============================== */

    function filterForQuery(cards, query, limit) {
        var q = trimStr(query).toLowerCase();
        if (!q || !cards || !cards.length) return [];
        limit = limit || 24;
        var out = [];
        var seen = {};
        for (var i = 0; i < cards.length; i++) {
            var c = cards[i];
            if (!c) continue;
            var uid = c.slug || c.ytId || c.url || c.title;
            var uidKey = uid ? String(uid) : '';
            if (uidKey && isSafeKey(uidKey) && Object.prototype.hasOwnProperty.call(seen, uidKey)) continue;
            var hay = (
                (c.title || '') + ' ' +
                (c.creator || '') + ' ' +
                joinGenres(c.genres) + ' ' +
                (c.slug || '')
            ).toLowerCase();
            if (hay.indexOf(q) >= 0) {
                if (uidKey && isSafeKey(uidKey)) seen[uidKey] = true;
                out.push(c);
                if (out.length >= limit) break;
            }
        }
        return out;
    }

    /**
     * Searches cached local pool + /new + / pages up to 240 cards cleanly.
     * @param {string} query
     * @param {number} limit
     * @param {boolean} showVertical
     * @param {function(Error|null, Array<Object>):void} callback
     */
    function searchLocalAndSite(query, limit, showVertical, callback) {
        if (typeof showVertical === 'function') {
            callback = showVertical;
            showVertical = false;
        }
        callback = typeof callback === 'function' ? callback : noop;
        var q = trimStr(query).slice(0, 64);
        limit = limit || 24;
        if (!q) {
            callback(null, []);
            return;
        }

        function finishPool(pool) {
            var filtered = filterCards(pool, showVertical);
            callback(null, filterForQuery(filtered, q, limit));
        }

        if (searchPoolCache && searchPoolExpire > nowMs()) {
            finishPool(searchPoolCache);
            return;
        }

        var pool = [];
        var seen = {};
        var pending = 2;
        var anyOk = false;

        function addCard(c) {
            if (!c || pool.length >= 240) return;
            var uid = c.slug || c.ytId || c.url || c.title;
            var uidKey = uid ? String(uid) : '';
            if (uidKey && isSafeKey(uidKey) && Object.prototype.hasOwnProperty.call(seen, uidKey)) return;
            if (uidKey && isSafeKey(uidKey)) seen[uidKey] = true;
            pool.push(c);
        }

        function onOneDone() {
            pending--;
            if (pending > 0) return;
            if (!anyOk && !pool.length) {
                callback(new Error('search_fetch_failed'), []);
                return;
            }
            searchPoolCache = pool;
            searchPoolExpire = nowMs() + NET_CACHE_TTL;
            finishPool(pool);
        }

        netRequest(AIFILMFLIX_BASE + '/new', { method: 'GET', cacheKey: 'site_new' }, function (err, html) {
            if (!err && html) {
                anyOk = true;
                var list = extractCards(html, 240, true);
                for (var i = 0; i < list.length; i++) addCard(list[i]);
            }
            onOneDone();
        });

        netRequest(AIFILMFLIX_BASE + '/', { method: 'GET', cacheKey: 'site_home' }, function (err, html) {
            if (!err && html) {
                anyOk = true;
                var rows = parseHome(html, 40, true);
                for (var r = 0; r < rows.length; r++) {
                    var cards = rows[r].cards || [];
                    for (var c = 0; c < cards.length; c++) addCard(cards[c]);
                }
            }
            onOneDone();
        });
    }

    /* =========================== Media Resolvers ============================ */

    function langMatch(hay, lang) {
        if (!hay || !lang) return false;
        var l = String(lang).toLowerCase().replace(/[^a-z]/g, '');
        if (!l) return false;
        return new RegExp('(^|[^a-z])' + l + '([^a-z]|$)').test(hay);
    }

    function fmtBitrate(f) {
        var b = f ? (f.bitrate || f.averageBitrate || 0) : 0;
        return parseInt(b, 10) || 0;
    }

    function fmtAudioLang(f) {
        var s = '';
        if (f && f.audioTrack) {
            if (f.audioTrack.id) s += ' ' + f.audioTrack.id;
            if (f.audioTrack.displayName) s += ' ' + f.audioTrack.displayName;
        }
        if (f && f.xtags) s += ' ' + f.xtags;
        return s.toLowerCase();
    }

    /**
     * Selects best matching audio format from adaptiveFormats for requested language.
     * @param {Array<Object>} adaptiveFormats
     * @param {string} prefLang
     * @param {boolean} allowOpus
     * @returns {Object|null}
     */
    function selectAudioTrack(adaptiveFormats, prefLang, allowOpus) {
        var list = [], i, f, mt, want;
        if (!adaptiveFormats || !adaptiveFormats.length) return null;
        for (i = 0; i < adaptiveFormats.length; i++) {
            f = adaptiveFormats[i];
            mt = (f && f.mimeType ? f.mimeType : '').toLowerCase();
            if (mt.indexOf('audio/') !== 0) continue;
            if (mt.indexOf('mp4a') === -1) {
                if (allowOpus !== true) continue;
                if (mt.indexOf('opus') === -1 && mt.indexOf('audio/webm') === -1) continue;
            }
            list.push(f);
        }
        if (!list.length) return null;
        want = String(prefLang || '').toLowerCase();
        if (want && want !== 'original' && want !== 'auto') {
            for (i = 0; i < list.length; i++) {
                if (langMatch(fmtAudioLang(list[i]), want)) return list[i];
            }
        }
        for (i = 0; i < list.length; i++) {
            if (list[i].audioTrack && list[i].audioTrack.audioIsDefault) return list[i];
        }
        var best = list[0];
        for (i = 1; i < list.length; i++) {
            if (fmtBitrate(list[i]) > fmtBitrate(best)) best = list[i];
        }
        return best;
    }

    function codecString(f) {
        var mt = (f && f.mimeType) ? f.mimeType : '';
        var i = mt.indexOf('codecs=');
        if (i === -1) return '';
        var s = mt.slice(i + 7);
        if (s.charAt(0) === '"') {
            s = s.slice(1);
            var q = s.indexOf('"');
            if (q !== -1) s = s.slice(0, q);
        }
        return s.toLowerCase();
    }

    function vcodecOk(f, mode) {
        var c = codecString(f);
        if (c.indexOf('avc1') === 0) return true;
        if (mode === 'compat') return false;
        if (c.indexOf('av01') === 0) return true;
        if (c.indexOf('vp09') === 0) return true;
        if (c.indexOf('vp9') === 0) return true;
        return false;
    }

    function mpdParts(f) {
        var mt = (f && f.mimeType) ? f.mimeType : '';
        var semi = mt.indexOf(';');
        var base = (semi === -1 ? mt : mt.slice(0, semi)).replace(/\s+/g, '');
        var codecs = codecString(f);
        if (!codecs) codecs = (base.indexOf('audio') === 0) ? 'mp4a.40.2' : 'avc1.4D401F';
        return { mime: base || 'video/mp4', codecs: codecs };
    }

    function xmlEsc(s) {
        return String(s === undefined || s === null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatRange(r) {
        if (!r) return '';
        if (typeof r === 'object') {
            if (r.start !== undefined && r.end !== undefined) return String(r.start) + '-' + String(r.end);
            return '';
        }
        return String(r);
    }

    function pickVideo(adaptive, limit, mode) {
        var best = null, i, f, h;
        for (i = 0; i < adaptive.length; i++) {
            f = adaptive[i];
            if ((f.mimeType || '').indexOf('video/') !== 0) continue;
            if (!vcodecOk(f, mode)) continue;
            if (!f.url || !formatRange(f.indexRange) || !formatRange(f.initRange)) continue;
            h = parseInt(f.height, 10) || 0;
            if (h > limit) continue;
            if (!best || h > (parseInt(best.height, 10) || 0) ||
                (h === (parseInt(best.height, 10) || 0) && fmtBitrate(f) > fmtBitrate(best))) {
                best = f;
            }
        }
        return best;
    }

    function pickMuxed(list, limit, mode) {
        var best = null, low = null, i, f, h;
        for (i = 0; i < list.length; i++) {
            f = list[i];
            if ((f.mimeType || '').indexOf('video/') !== 0) continue;
            if (mode === 'compat' && (f.mimeType || '').indexOf('mp4') === -1) continue;
            if (!f.url) continue;
            h = parseInt(f.height, 10) || 0;
            if (!low || h < (parseInt(low.height, 10) || 0)) low = f;
            if (h > limit) continue;
            if (!best || h > (parseInt(best.height, 10) || 0)) best = f;
        }
        return best || low;
    }

    /**
     * Builds an MPEG-DASH MPD Blob URL supporting string or {start, end} ranges.
     * Accepts either (videoFmt, audioFmt, durationSec) or (adaptiveFormats, durationSec).
     * @returns {Object|null}
     */
    function buildDashMpdBlobUrl(videoFmt, audioFmt, durationSec) {
        if (typeof Blob === 'undefined') return null;
        if (typeof window === 'undefined' || !window.URL || typeof window.URL.createObjectURL !== 'function') return null;

        if (Object.prototype.toString.call(videoFmt) === '[object Array]') {
            var adaptive = videoFmt;
            var durArg = (typeof audioFmt === 'number') ? audioFmt : (durationSec || 0);
            var mode = getEffectiveCodecMode();
            var limit = getMaxHeightLimit();
            var prefLang = String(getSetting('aifilmflix_audio_lang', 'ru'));
            videoFmt = pickVideo(adaptive, limit, mode);
            audioFmt = videoFmt ? selectAudioTrack(adaptive, prefLang, mode !== 'compat') : null;
            durationSec = durArg;
        }

        if (!videoFmt || !audioFmt || !videoFmt.url || !audioFmt.url) return null;
        var vInit = formatRange(videoFmt.initRange);
        var vIdx = formatRange(videoFmt.indexRange);
        var aInit = formatRange(audioFmt.initRange);
        var aIdx = formatRange(audioFmt.indexRange);
        if (!vInit || !vIdx || !aInit || !aIdx) return null;

        var v = mpdParts(videoFmt), a = mpdParts(audioFmt);
        var dur = Math.round(durationSec || 0);
        var durAttr = dur > 0 ? 'PT' + dur + 'S' : 'PT1H';
        var lang = (audioFmt.audioTrack && audioFmt.audioTrack.id) ? audioFmt.audioTrack.id : 'und';

        var x = '<?xml version="1.0" encoding="UTF-8"?>';
        x += '<MPD xmlns="urn:mpeg:dash:schema:mpd:2011" profiles="urn:mpeg:dash:profile:isoff-on-demand:2011" type="static" mediaPresentationDuration="' + durAttr + '" minBufferTime="PT1.5S">';
        x += '<Period id="p0" start="PT0S">';
        x += '<AdaptationSet id="1" mimeType="' + xmlEsc(v.mime) + '" segmentAlignment="true" startWithSAP="1" subsegmentAlignment="true" subsegmentStartsWithSAP="1">';
        x += '<Representation id="v1" codecs="' + xmlEsc(v.codecs) + '" bandwidth="' + (fmtBitrate(videoFmt) || 1000000) + '"';
        if (videoFmt.width) x += ' width="' + parseInt(videoFmt.width, 10) + '"';
        if (videoFmt.height) x += ' height="' + parseInt(videoFmt.height, 10) + '"';
        if (videoFmt.fps) x += ' frameRate="' + xmlEsc(videoFmt.fps) + '"';
        x += '><BaseURL>' + xmlEsc(videoFmt.url) + '</BaseURL>';
        x += '<SegmentBase indexRange="' + xmlEsc(vIdx) + '"><Initialization range="' + xmlEsc(vInit) + '"/></SegmentBase>';
        x += '</Representation></AdaptationSet>';
        x += '<AdaptationSet id="2" mimeType="' + xmlEsc(a.mime) + '" lang="' + xmlEsc(lang) + '" segmentAlignment="true">';
        x += '<Representation id="a1" codecs="' + xmlEsc(a.codecs) + '" bandwidth="' + (fmtBitrate(audioFmt) || 128000) + '"';
        if (audioFmt.audioSampleRate) x += ' audioSamplingRate="' + parseInt(audioFmt.audioSampleRate, 10) + '"';
        x += '><BaseURL>' + xmlEsc(audioFmt.url) + '</BaseURL>';
        x += '<SegmentBase indexRange="' + xmlEsc(aIdx) + '"><Initialization range="' + xmlEsc(aInit) + '"/></SegmentBase>';
        x += '</Representation></AdaptationSet></Period></MPD>';

        var blobUrl;
        try {
            blobUrl = window.URL.createObjectURL(new Blob([x], { type: 'application/dash+xml' }));
        } catch (e) {
            return null;
        }
        if (!blobUrl) return null;
        activeBlobUrls.push(blobUrl);
        while (activeBlobUrls.length > 8) {
            try { window.URL.revokeObjectURL(activeBlobUrls.shift()); } catch (e2) {}
        }
        return { url: blobUrl + '#.mpd', blobUrl: blobUrl, type: 'dash' };
    }

    function vttUrlOf(base, extra) {
        var u = base + (base.indexOf('?') === -1 ? '?' : '&') + 'fmt=vtt';
        if (extra) u += '&tlang=' + encodeURIComponent(extra);
        return u;
    }

    /**
     * Extracts WebVTT subtitles with silent fallback if translated request fails (e.g. 429).
     * @param {Array<Object>} captionTracks
     * @param {string} subLang
     * @param {function(Array<Object>):void} callback
     */
    function extractYoutubeSubtitles(captionTracks, subLang, callback) {
        var out = [], i, t, base = null;
        var rawWant = String(subLang || getSetting('aifilmflix_subtitle_lang', 'auto') || 'auto').toLowerCase();
        var want = (rawWant === 'auto' || !rawWant) ? getLampaLang() : rawWant;
        callback = typeof callback === 'function' ? callback : noop;
        if (!captionTracks || !captionTracks.length) { callback([]); return; }

        for (i = 0; i < captionTracks.length; i++) {
            t = captionTracks[i];
            if (!t || !t.baseUrl) continue;
            if (!base) base = t;
            if (want !== 'off' && t.languageCode === want) base = t;
            var label = (t.name && t.name.simpleText) || t.displayName || t.languageCode || 'sub';
            out.push({ label: label, language: t.languageCode || '', url: vttUrlOf(t.baseUrl) });
        }

        if (want === 'off' || !base || base.languageCode === want) {
            callback(out);
            return;
        }

        var trUrl = vttUrlOf(base.baseUrl, want);
        netRequest(trUrl, { method: 'GET', timeout: 12000, allowExternal: true }, function (err, resp) {
            var body = (typeof resp === 'string') ? resp : (resp && (resp.body || resp.text || resp.data) || '');
            if (!err && typeof body === 'string' && body.indexOf('WEBVTT') !== -1) {
                out.unshift({ label: want, language: want, url: trUrl });
            }
            callback(out);
        });
    }

    function respJson(resp) {
        if (!resp) return null;
        if (typeof resp === 'string') return safeJsonParse(resp, null);
        if (typeof resp.body === 'string') return safeJsonParse(resp.body, null);
        if (resp.body && typeof resp.body === 'object') return resp.body;
        if (resp.data && typeof resp.data === 'object') return resp.data;
        if (typeof resp.data === 'string') return safeJsonParse(resp.data, null);
        if (resp.streamingData || resp.playabilityStatus) return resp;
        return null;
    }

    function buildQualityMap(muxed, adaptive, limit, mode) {
        var out = [], seen = {}, i, f, h, hKey;
        for (i = 0; i < muxed.length; i++) {
            f = muxed[i];
            if ((f.mimeType || '').indexOf('video/') !== 0 || !vcodecOk(f, mode)) continue;
            h = parseInt(f.height, 10) || 0;
            hKey = String(h);
            if (!h || h > limit || !isSafeKey(hKey) || Object.prototype.hasOwnProperty.call(seen, hKey)) continue;
            seen[hKey] = 1;
            out.push({ label: h + 'p', height: h, url: f.url || '' });
        }
        for (i = 0; i < adaptive.length; i++) {
            f = adaptive[i];
            if ((f.mimeType || '').indexOf('video/') !== 0 || !vcodecOk(f, mode)) continue;
            h = parseInt(f.height, 10) || 0;
            hKey = String(h);
            if (!h || h > limit || !isSafeKey(hKey) || Object.prototype.hasOwnProperty.call(seen, hKey)) continue;
            seen[hKey] = 1;
            out.push({ label: h + 'p', height: h, url: '' });
        }
        out.sort(function (a, b) { return b.height - a.height; });
        return out;
    }

    function buildYtResult(data, videoId, opts) {
        var sd = data.streamingData || {};
        var adaptive = sd.adaptiveFormats || [];
        if (videoId && adaptive && adaptive.length) {
            setCachedAudioLangs(videoId, extractAudioLangs(adaptive));
        }
        var muxed = sd.formats || [];
        var durMs = parseInt(sd.approxDurationMs, 10) || 0;
        var duration = durMs ? Math.round(durMs / 1000) : (parseInt(data.videoDetails && data.videoDetails.lengthSeconds, 10) || 0);
        var limit = getMaxHeightLimit();
        var mode = getEffectiveCodecMode();
        var prefLang = String((opts && opts.audioLang) || getSetting('aifilmflix_audio_lang', 'ru'));
        var vfmt = pickVideo(adaptive, limit, mode);
        var afmt = vfmt ? selectAudioTrack(adaptive, prefLang, mode !== 'compat') : null;
        var qmap = buildQualityMap(muxed, adaptive, limit, mode);
        var title = (data.videoDetails && data.videoDetails.title) || '';
        var playerMode = (opts && opts.player) ? opts.player : (isInnerPlayer() ? 'inner' : 'external');
        var isInner = playerMode !== 'external';
        var m, mux;

        if (isInner && typeof dashjs !== 'undefined' && vfmt && afmt) {
            m = buildDashMpdBlobUrl(vfmt, afmt, duration);
            if (m) {
                return {
                    mode: 'dash', type: 'dash', url: m.url, blobUrl: m.blobUrl,
                    quality: qmap, qualityMap: qmap, videoId: videoId, title: title, duration: duration
                };
            }
        }
        if (sd.hlsManifestUrl) {
            return {
                mode: 'hls', type: 'hls', url: sd.hlsManifestUrl,
                quality: qmap, qualityMap: qmap, videoId: videoId, title: title, duration: duration
            };
        }
        mux = pickMuxed(muxed, limit, mode);
        if (mux) {
            return {
                mode: 'progressive', type: 'mp4', url: mux.url,
                quality: qmap, qualityMap: qmap, videoId: videoId, title: title, duration: duration
            };
        }
        return null;
    }

    function pruneYtCache() {
        var keys = [], k, i;
        for (k in ytCache) {
            if (Object.prototype.hasOwnProperty.call(ytCache, k)) keys.push(k);
        }
        if (keys.length <= YT_CACHE_MAX) return;
        keys.sort(function (a, b) { return ytCache[a].t - ytCache[b].t; });
        for (i = 0; i < keys.length - YT_CACHE_MAX; i++) delete ytCache[keys[i]];
    }

    function ytPlayer(videoId, clientName, clientVersion, cb) {
        var clientObj = { clientName: clientName, clientVersion: clientVersion, hl: 'en', gl: 'US' };
        if (clientName === 'IOS') {
            clientObj.deviceMake = 'Apple';
            clientObj.deviceModel = 'iPhone16,2';
            clientObj.osName = 'iPhone';
            clientObj.osVersion = '18.3.2.22D82';
        } else if (clientName === 'ANDROID') {
            clientObj.androidSdkVersion = 35;
            clientObj.osName = 'Android';
            clientObj.osVersion = '15';
        }
        var body;
        try {
            body = JSON.stringify({
                videoId: videoId,
                context: { client: clientObj },
                contentCheckOk: true,
                racyCheckOk: true
            });
        } catch (e) { cb(null); return; }

        netRequest('https://youtubei.googleapis.com/youtubei/v1/player?prettyPrint=false', {
            method: 'POST',
            timeout: 15000,
            headers: {
                'Content-Type': 'application/json',
                'X-YouTube-Client-Name': clientName === 'IOS' ? '5' : '3',
                'X-YouTube-Client-Version': clientVersion
            },
            body: body
        }, function (err, resp) {
            var j = respJson(resp);
            if (err || !j || !j.streamingData) { cb(null); return; }
            var st = j.playabilityStatus && j.playabilityStatus.status;
            if (st && st !== 'OK') { cb(null); return; }
            cb(j);
        });
    }

    function tryApiUrl(base, videoId, cb) {
        if (!base || typeof base !== 'string') { cb(null); return; }
        var u = trimStr(base);
        if (u.indexOf('{id}') !== -1) u = u.replace(/\{id\}/g, encodeURIComponent(videoId));
        else u += (u.indexOf('?') === -1 ? '?' : '&') + 'id=' + encodeURIComponent(videoId);
        u = isValidHttpUrl(u);
        if (!u) { cb(null); return; }

        netRequest(u, { method: 'GET', timeout: 12000, allowExternal: true }, function (err, resp) {
            var j = respJson(resp);
            if (err || !j) { cb(null); return; }
            var link = j.url || j.stream || j.src || j.hls || j.dash || (j.data && (j.data.url || j.data.stream));
            link = isValidHttpUrl(String(link || ''));
            if (!link) { cb(null); return; }
            var isHls = link.toLowerCase().indexOf('.m3u8') !== -1;
            cb({
                mode: isHls ? 'hls' : 'progressive',
                type: isHls ? 'hls' : 'mp4',
                url: link,
                quality: [],
                qualityMap: [],
                source: 'api'
            });
        });
    }

    function fallbackWatchPage(videoId, platform, extra) {
        var p = platform || 'upload';
        var r = { mode: 'watch_iframe', platform: p, videoId: String(videoId || ''), embedUrl: '' };
        if (p === 'youtube' && videoId) {
            r.embedUrl = 'https://www.youtube.com/embed/' + encodeURIComponent(videoId) + '?autoplay=1&rel=0&controls=1&fs=1&enablejsapi=1&hl=' + encodeURIComponent(getLampaLang());
        } else if (p === 'vimeo' && videoId) {
            r.embedUrl = 'https://player.vimeo.com/video/' + encodeURIComponent(videoId) + '?autoplay=1';
        }
        if (extra) {
            for (var k in extra) {
                if (Object.prototype.hasOwnProperty.call(extra, k) && isSafeKey(k) && !r[k]) r[k] = extra[k];
            }
            if (!r.embedUrl && extra.url) r.embedUrl = safeHttpUrl(extra.url) || '';
        }
        return r;
    }

    /**
     * Resolves a YouTube videoId (or watch object) via optional APIs -> Innertube -> WatchPage fallback.
     * Supports (videoId, callback) and (videoId, opts, callback).
     */
    function resolveYoutube(videoId, opts, callback) {
        if (typeof opts === 'function') {
            callback = opts;
            opts = {};
        }
        opts = opts || {};
        callback = typeof callback === 'function' ? callback : noop;

        var key = '';
        if (videoId && typeof videoId === 'object') {
            key = videoId.ytId || extractYtId(videoId.embed || videoId.src || '');
        } else {
            key = extractYtId(videoId) || String(videoId || '');
        }
        if (!key) { callback(fallbackWatchPage('', 'youtube', null)); return; }

        var hit = isSafeKey(key) ? ytCache[key] : null;
        if (hit && (nowMs() - hit.t) < YT_CACHE_TTL) {
            callback(hit.data);
            return;
        }

        function done(res) {
            if (isSafeKey(key)) {
                ytCache[key] = { t: nowMs(), data: res };
                pruneYtCache();
            }
            callback(res);
        }

        function finishYt(data) {
            var res = data ? buildYtResult(data, key, opts) : null;
            if (!res) { done(fallbackWatchPage(key, 'youtube', null)); return; }
            res.videoId = key;
            var rawSub = String(opts.subLang || getSetting('aifilmflix_subtitle_lang', 'auto') || 'auto').toLowerCase();
            var subLang = (rawSub === 'auto' || !rawSub) ? getLampaLang() : rawSub;
            var tl = data && data.captions && data.captions.playerCaptionsTracklistRenderer;
            var tracks = tl && tl.captionTracks;
            if (tracks && tracks.length) {
                extractYoutubeSubtitles(tracks, subLang, function (subs) {
                    res.subtitles = subs;
                    done(res);
                });
            } else {
                res.subtitles = [];
                done(res);
            }
        }

        function tryInnertube() {
            ytPlayer(key, 'IOS', '20.10.4', function (d1) {
                if (d1) { finishYt(d1); return; }
                ytPlayer(key, 'ANDROID', '20.10.38', function (d2) { finishYt(d2 || null); });
            });
        }

        var apis = [];
        var gw = getSetting('aifilmflix_gateway_api', '');
        var hl = getSetting('aifilmflix_hls_api', '');
        if (gw) apis.push(gw);
        if (hl) apis.push(hl);
        var ai = 0;

        function nextApi() {
            if (ai >= apis.length) { tryInnertube(); return; }
            tryApiUrl(apis[ai++], key, function (r) {
                if (r) { r.videoId = key; r.subtitles = []; done(r); }
                else nextApi();
            });
        }
        nextApi();
    }

    function vimeoIdOf(s) {
        var str = String(s || '');
        var m = str.match(/video\/(\d+)/) || str.match(/\/(\d+)/) || str.match(/(\d{5,})/);
        return m ? m[1] : '';
    }

    /**
     * Resolves a Vimeo embed URL or numeric ID to progressive MP4, HLS, or iframe fallback.
     * @param {string|Object} embedOrId
     * @param {function(Object):void} callback
     */
    function resolveVimeo(embedOrId, callback) {
        callback = typeof callback === 'function' ? callback : noop;
        var raw = (embedOrId && typeof embedOrId === 'object') ? (embedOrId.vimeoId || embedOrId.embed || embedOrId.src || '') : embedOrId;
        var id = vimeoIdOf(raw);
        if (!id) { callback(fallbackWatchPage('', 'vimeo', null)); return; }

        netRequest('https://player.vimeo.com/video/' + id + '/config', {
            method: 'GET',
            timeout: 12000,
            headers: { 'Referer': 'https://player.vimeo.com/' }
        }, function (err, resp) {
            var j = respJson(resp);
            var files = j && j.request && j.request.files;
            if (err || !files) { callback(fallbackWatchPage(id, 'vimeo', null)); return; }

            var limit = getMaxHeightLimit();
            var prog = files.progressive || [];
            var best = null, qmap = [], i, p, h;
            for (i = 0; i < prog.length; i++) {
                p = prog[i];
                h = parseInt(p.height, 10) || 0;
                if (!p.url) continue;
                if (h && h <= limit && (!best || h > (parseInt(best.height, 10) || 0))) best = p;
                if (h && h <= limit) qmap.push({ label: h + 'p', height: h, url: p.url });
            }
            qmap.sort(function (a, b) { return b.height - a.height; });

            if (best) {
                callback({
                    mode: 'progressive', type: 'mp4',
                    url: safeHttpUrl(best.url) || best.url,
                    videoId: id, quality: qmap, qualityMap: qmap, subtitles: []
                });
                return;
            }

            var hls = '';
            if (files.hls && files.hls.default_cdn && files.hls.cdns && files.hls.cdns[files.hls.default_cdn]) {
                hls = files.hls.cdns[files.hls.default_cdn].url || '';
            }
            if (!hls && files.hls && files.hls.cdns) {
                for (var k in files.hls.cdns) {
                    if (Object.prototype.hasOwnProperty.call(files.hls.cdns, k) && files.hls.cdns[k] && files.hls.cdns[k].url) {
                        hls = files.hls.cdns[k].url;
                        break;
                    }
                }
            }
            if (hls) {
                callback({ mode: 'hls', type: 'hls', url: hls, videoId: id, quality: qmap, qualityMap: qmap, subtitles: [] });
                return;
            }
            callback(fallbackWatchPage(id, 'vimeo', null));
        });
    }

    /**
     * Resolves upload / /api/media/... / direct stream or iframe embed URL.
     * @param {string|Object} srcOrEmbed
     * @param {function(Object):void} callback
     */
    function resolveUpload(srcOrEmbed, callback) {
        callback = typeof callback === 'function' ? callback : noop;
        var raw = (srcOrEmbed && typeof srcOrEmbed === 'object')
            ? String(srcOrEmbed.src || srcOrEmbed.embed || '')
            : String(srcOrEmbed || '');
        var src = raw;
        var m = raw.match(/src\s*=\s*["']([^"']+)["']/i);
        if (m) src = m[1];
        src = safeHttpUrl(src);
        if (!src) { callback(fallbackWatchPage('', 'upload', { url: raw })); return; }

        var low = src.toLowerCase();
        if (low.indexOf('.m3u8') !== -1) { callback({ mode: 'hls', type: 'hls', url: src, subtitles: [] }); return; }
        if (low.indexOf('.mpd') !== -1) { callback({ mode: 'dash', type: 'dash', url: src, subtitles: [] }); return; }
        if (low.indexOf('/api/media/') !== -1 || low.indexOf('.mp4') !== -1 || low.indexOf('.webm') !== -1 ||
            low.indexOf('.mkv') !== -1 || low.indexOf('.m4v') !== -1) {
            callback({ mode: 'progressive', type: 'mp4', url: src, subtitles: [] });
            return;
        }
        var yt = extractYtId(src);
        if (yt) { resolveYoutube(yt, callback); return; }
        if (low.indexOf('vimeo.com') !== -1) { resolveVimeo(src, callback); return; }
        callback(fallbackWatchPage('', 'upload', { url: src }));
    }

    function cleanupYoutube() {
        for (var i = 0; i < activeBlobUrls.length; i++) {
            try {
                if (typeof window !== 'undefined' && window.URL && window.URL.revokeObjectURL) {
                    window.URL.revokeObjectURL(activeBlobUrls[i]);
                }
            } catch (e) {}
        }
        activeBlobUrls.length = 0;
        ytCache = {};
    }

    /* =========================== Audio Language Badge ======================= */

    function extractAudioLangs(adaptiveFormats) {
        var out = [], seen = {}, i, f, mt, tid, code;
        if (!adaptiveFormats || !adaptiveFormats.length) return out;
        for (i = 0; i < adaptiveFormats.length; i++) {
            f = adaptiveFormats[i];
            if (!f) continue;
            mt = (f.mimeType || '').toLowerCase();
            if (mt.indexOf('audio/') !== 0) continue;
            tid = (f.audioTrack && f.audioTrack.id) ? String(f.audioTrack.id).toLowerCase() : '';
            if (!tid) continue;
            code = tid.split('.')[0].split('-')[0].split('_')[0].replace(/[^a-z]/g, '');
            if (code === 'ua') code = 'uk';
            if (!code || code === 'und' || !isSafeKey(code) || Object.prototype.hasOwnProperty.call(seen, code)) continue;
            seen[code] = 1;
            out.push(code);
        }
        return out;
    }

    function removeAudioCacheKey(videoId) {
        if (isSafeKey(videoId)) delete audioLangCache[videoId];
        for (var i = audioLangOrder.length - 1; i >= 0; i--) {
            if (audioLangOrder[i] === videoId) audioLangOrder.splice(i, 1);
        }
    }

    function getCachedAudioLangs(videoId) {
        if (!videoId) return null;
        var key = String(videoId);
        if (!isSafeKey(key)) return null;
        var entry = Object.prototype.hasOwnProperty.call(audioLangCache, key) ? audioLangCache[key] : null;
        if (!entry) return null;
        if ((nowMs() - entry.t) >= AUDIO_CACHE_TTL) {
            removeAudioCacheKey(key);
            return null;
        }
        return entry.langs;
    }

    function setCachedAudioLangs(videoId, langs) {
        if (!videoId) return;
        var key = String(videoId);
        if (!isSafeKey(key)) return;
        var clean = [];
        if (langs && langs.length) {
            for (var i = 0; i < langs.length; i++) {
                if (langs[i]) clean.push(String(langs[i]));
            }
        }
        if (Object.prototype.hasOwnProperty.call(audioLangCache, key)) {
            audioLangCache[key] = { langs: clean, t: nowMs() };
            return;
        }
        audioLangCache[key] = { langs: clean, t: nowMs() };
        audioLangOrder.push(key);
        while (audioLangOrder.length > AUDIO_CACHE_MAX) {
            var oldest = audioLangOrder.shift();
            if (oldest !== undefined && isSafeKey(oldest)) delete audioLangCache[oldest];
        }
    }

    function isAudioBadgeEnabled() {
        var mode = String(getSetting('aifilmflix_audio_badge', 'auto')).toLowerCase();
        if (mode === '0' || mode === 'false' || mode === 'off') return false;
        if (mode === '1' || mode === 'true' || mode === 'on') return true;
        if (isTvOrAndroid()) return !isLegacyTv();
        return trimStr(String(getSetting('aifilmflix_proxy', '') || '')) !== '';
    }

    function getTargetBadgeLang() {
        var pref = trimStr(String(getSetting('aifilmflix_audio_lang', 'ru') || 'ru')).toLowerCase();
        if (!pref || pref === 'auto') pref = getLampaLang();
        if (pref === 'original' || pref === 'off') return '';
        pref = pref.split('-')[0].split('_')[0].replace(/[^a-z]/g, '');
        if (pref === 'ua') pref = 'uk';
        return pref;
    }

    function tripAudioBreaker(ms) {
        var dur = (typeof ms === 'number' && ms > 0) ? ms : AUDIO_BREAKER_MS;
        audioProbeBlockedUntil = nowMs() + dur;
        return audioProbeBlockedUntil;
    }

    function isCardInDom(cardEl) {
        if (!cardEl) return false;
        if (typeof cardEl.isConnected === 'boolean') return cardEl.isConnected;
        if (typeof document !== 'undefined' && document.body && typeof document.body.contains === 'function') {
            return document.body.contains(cardEl);
        }
        return Boolean(cardEl.parentNode);
    }

    function clearAudioBadge(cardEl) {
        if (!cardEl || typeof cardEl.querySelector !== 'function') return;
        var existing = cardEl.querySelector('.card__aif-audio');
        if (existing && existing.parentNode) {
            existing.parentNode.removeChild(existing);
        }
    }

    function renderAudioBadge(cardEl, langs) {
        if (!cardEl || typeof cardEl.querySelector !== 'function') return false;
        var view = cardEl.querySelector('.card__view');
        if (!view) return false;
        var target = getTargetBadgeLang();
        if (!target || !langs || !langs.length) {
            clearAudioBadge(cardEl);
            return false;
        }
        var found = false;
        for (var i = 0; i < langs.length; i++) {
            if (String(langs[i]).toLowerCase() === target) {
                found = true;
                break;
            }
        }
        if (!found) {
            clearAudioBadge(cardEl);
            return false;
        }
        var badge = view.querySelector ? view.querySelector('.card__aif-audio') : cardEl.querySelector('.card__aif-audio');
        if (!badge) {
            badge = document.createElement('div');
            badge.className = 'card__aif-audio';
            view.appendChild(badge);
        }
        badge.textContent = target.toUpperCase();
        return true;
    }

    function cancelAudioProbe() {
        audioProbeSeq++;
        if (audioProbeTimer) {
            clearTimeout(audioProbeTimer);
            audioProbeTimer = null;
        }
    }

    function clearAudioProbeState(preserveCache) {
        cancelAudioProbe();
        audioProbeGen++;
        audioProbeInFlight = false;
        if (!preserveCache) {
            audioLangCache = {};
            audioLangOrder = [];
            audioProbeLastAt = 0;
            audioProbeBlockedUntil = 0;
        }
    }

    function probeCardAudioLang(videoId, callback) {
        callback = typeof callback === 'function' ? callback : noop;
        var id = extractYtId(videoId) || '';
        if (!id) {
            callback(new Error('invalid_id'), [], 'invalid');
            return null;
        }
        var cached = getCachedAudioLangs(id);
        if (cached !== null) {
            callback(null, cached, 'cache');
            return null;
        }
        var now = nowMs();
        if (now < audioProbeBlockedUntil) {
            callback(null, [], 'blocked');
            return null;
        }
        if (audioProbeInFlight) {
            callback(null, [], 'busy');
            return null;
        }
        if (audioProbeLastAt > 0) {
            var cooldownMs = AUDIO_PROBE_COOLDOWN_MS + Math.floor(Math.random() * 1200);
            if ((now - audioProbeLastAt) < cooldownMs) {
                callback(null, [], 'cooldown');
                return null;
            }
        }

        var payload;
        try {
            payload = JSON.stringify({
                videoId: id,
                context: {
                    client: {
                        clientName: 'IOS',
                        clientVersion: '20.10.4',
                        deviceMake: 'Apple',
                        deviceModel: 'iPhone16,2',
                        osName: 'iPhone',
                        osVersion: '18.3.2.22D82',
                        hl: 'en',
                        gl: 'US'
                    }
                },
                contentCheckOk: true,
                racyCheckOk: true
            });
        } catch (e) {
            callback(e, [], 'error');
            return null;
        }

        audioProbeInFlight = true;
        audioProbeLastAt = now;
        var probeGen = audioProbeGen;
        var settled = false;

        return netRequest('https://youtubei.googleapis.com/youtubei/v1/player?prettyPrint=false', {
            method: 'POST',
            timeout: 10000,
            truncate: false,
            headers: {
                'Content-Type': 'application/json',
                'X-YouTube-Client-Name': '5',
                'X-YouTube-Client-Version': '20.10.4'
            },
            body: payload
        }, function (err, bodyStr) {
            if (settled) return;
            settled = true;
            if (probeGen === audioProbeGen) audioProbeInFlight = false;

            if (err) {
                var em = String(err.message || err || '');
                if (err.status === 429 || err.status === 403 ||
                    em.indexOf('http_429') !== -1 || em.indexOf('http_403') !== -1 ||
                    (bodyStr && String(bodyStr).indexOf('LOGIN_REQUIRED') !== -1)) {
                    tripAudioBreaker();
                    callback(err, [], 'blocked');
                    return;
                }
                callback(err, [], 'error');
                return;
            }

            if (!bodyStr || typeof bodyStr !== 'string') {
                callback(new Error('empty_response'), [], 'error');
                return;
            }

            var j = safeJsonParse(bodyStr, null);
            if (!j || typeof j !== 'object') {
                callback(new Error('invalid_json'), [], 'error');
                return;
            }

            var st = (j.playabilityStatus && j.playabilityStatus.status) ? String(j.playabilityStatus.status) : '';
            if (st === 'LOGIN_REQUIRED' || st === 'ERROR' || st === 'UNPLAYABLE') {
                if (st === 'LOGIN_REQUIRED') {
                    tripAudioBreaker();
                    callback(new Error(st), [], 'blocked');
                    return;
                }
                callback(new Error(st), [], 'unplayable');
                return;
            }

            var adaptive = (j.streamingData && j.streamingData.adaptiveFormats) ? j.streamingData.adaptiveFormats : [];
            var langs = extractAudioLangs(adaptive);
            setCachedAudioLangs(id, langs);
            callback(null, langs, 'ok');
        });
    }

    function scheduleAudioProbe(videoId, cardEl) {
        cancelAudioProbe();
        if (!isAudioBadgeEnabled()) return;
        var id = extractYtId(videoId) || '';
        if (!id) return;

        var cached = getCachedAudioLangs(id);
        if (cached !== null) {
            if (cardEl && isCardInDom(cardEl)) renderAudioBadge(cardEl, cached);
            return;
        }

        if (nowMs() < audioProbeBlockedUntil) return;

        var mySeq = audioProbeSeq;
        audioProbeTimer = setTimeout(function () {
            audioProbeTimer = null;
            if (mySeq !== audioProbeSeq) return;
            if (!isAudioBadgeEnabled()) return;
            if (cardEl && !isCardInDom(cardEl)) return;

            probeCardAudioLang(id, function (err, langs, reason) {
                if (mySeq !== audioProbeSeq) return;
                if (!err && langs && (reason === 'ok' || reason === 'cache')) {
                    if (cardEl && isCardInDom(cardEl)) {
                        renderAudioBadge(cardEl, langs);
                    }
                }
            });
        }, AUDIO_PROBE_DEBOUNCE_MS);
    }

    /* =========================== Isolated History =========================== */

    function compactCard(c) {
        c = c || {};
        var ytId = c.ytId || extractYtId(c.embed || c.src || '');
        return {
            id: String(c.id || c.slug || ytId || c.title || ''),
            slug: String(c.slug || ''),
            url: String(c.url || ''),
            title: sanitizeText(c.title || c.name || ''),
            name: sanitizeText(c.title || c.name || ''),
            creator: sanitizeText(c.creator || ''),
            genres: c.genres || [],
            kind: String(c.kind || 'Feature'),
            platform: String(c.platform || ''),
            ytId: String(ytId || ''),
            embed: String(c.embed || ''),
            src: String(c.src || ''),
            poster: getCardPoster(c, false),
            posterHq: getCardPoster(c, true),
            img: getCardPoster(c, false),
            background: getCardPoster(c, true),
            isSeries: Boolean(c.isSeries),
            epCount: c.epCount || 0,
            score: c.score || 0,
            source: HISTORY_SOURCE,
            aif_isolated: true
        };
    }

    function getRecentCards() {
        var arr = [];
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Storage && Lampa.Storage.get) {
                var stored = Lampa.Storage.get(RECENT_KEY, []);
                if (typeof stored === 'string') stored = safeJsonParse(stored, []);
                if (Object.prototype.toString.call(stored) === '[object Array]') arr = stored;
            } else if (typeof localStorage !== 'undefined') {
                arr = safeJsonParse(localStorage.getItem(RECENT_KEY) || '[]', []) || [];
            }
        } catch (e) {
            arr = [];
        }
        var mods = getCardModules();
        for (var i = 0; i < arr.length; i++) {
            if (arr[i]) {
                arr[i].source = HISTORY_SOURCE;
                arr[i].params = { module: mods };
            }
        }
        return arr;
    }

    function pushRecent(card) {
        if (!card) return;
        try {
            var c = compactCard(card);
            if (!c.id && !c.title) return;
            var prev = getRecentCards();
            var out = [c];
            for (var i = 0; i < prev.length && out.length < RECENT_LIMIT; i++) {
                var a = prev[i] || {};
                if (c.slug && a.slug === c.slug) continue;
                if (c.id && a.id === c.id) continue;
                if (!c.id && !c.slug && a.title === c.title) continue;
                out.push(a);
            }
            if (typeof Lampa !== 'undefined' && Lampa.Storage && Lampa.Storage.set) {
                Lampa.Storage.set(RECENT_KEY, out);
            } else if (typeof localStorage !== 'undefined') {
                localStorage.setItem(RECENT_KEY, JSON.stringify(out));
            }
        } catch (e) {}
    }

    function purgeGlobalFavoriteHistory() {
        try {
            if (typeof Lampa === 'undefined' || !Lampa.Storage || !Lampa.Storage.get) return;
            var fav = Lampa.Storage.get('favorite', null);
            if (!fav || typeof fav !== 'object') return;
            var cards = (Object.prototype.toString.call(fav.card) === '[object Array]') ? fav.card : [];
            var ownIds = {}, keepIds = {}, i;
            for (i = 0; i < cards.length; i++) {
                if (cards[i] && cards[i].source === HISTORY_SOURCE) {
                    var oid = String(cards[i].id);
                    if (isSafeKey(oid)) ownIds[oid] = true;
                }
            }
            var otherKeys = ['book', 'like', 'wath'];
            for (var k = 0; k < otherKeys.length; k++) {
                var arr = (Object.prototype.toString.call(fav[otherKeys[k]]) === '[object Array]') ? fav[otherKeys[k]] : [];
                for (i = 0; i < arr.length; i++) {
                    var kid = String(arr[i]);
                    if (isSafeKey(kid)) keepIds[kid] = true;
                }
            }
            var changed = false;
            var histKeys = ['history', 'viewed', 'continued'];
            for (var h = 0; h < histKeys.length; h++) {
                var hk = histKeys[h];
                if (Object.prototype.toString.call(fav[hk]) !== '[object Array]') continue;
                var nextArr = [];
                for (i = 0; i < fav[hk].length; i++) {
                    var hid = String(fav[hk][i]);
                    if (isSafeKey(hid) && Object.prototype.hasOwnProperty.call(ownIds, hid)) { changed = true; continue; }
                    nextArr.push(fav[hk][i]);
                }
                if (nextArr.length !== fav[hk].length) fav[hk] = nextArr;
            }
            if (changed) {
                var nextCards = [];
                for (i = 0; i < cards.length; i++) {
                    var cc = cards[i];
                    var ccid = cc ? String(cc.id) : '';
                    if (!cc || cc.source !== HISTORY_SOURCE || (isSafeKey(ccid) && Object.prototype.hasOwnProperty.call(keepIds, ccid))) nextCards.push(cc);
                }
                fav.card = nextCards;
                Lampa.Storage.set('favorite', fav);
            }
        } catch (e) {}
    }

    function isolateHistory() {
        if (typeof window === 'undefined') return;
        window.__lampa_isolated_sources = window.__lampa_isolated_sources || {};
        window.__lampa_isolated_sources[HISTORY_SOURCE] = true;
        window.__lampa_isolated_sources['aifilmflix_recent'] = true;

        if (typeof Lampa !== 'undefined' && Lampa.Favorite && typeof Lampa.Favorite.add === 'function' && !Lampa.Favorite.add.__aifWrapped) {
            var prevAdd = Lampa.Favorite.add;
            var wrappedAdd = function (where, card) {
                try {
                    if (card && card.aif_isolated) return;
                    if (card && card.source && window.__lampa_isolated_sources[card.source]) {
                        if (where === 'history') pushRecent(card);
                        return;
                    }
                } catch (e) {}
                return prevAdd.apply(this, arguments);
            };
            wrappedAdd.__aifWrapped = true;
            Lampa.Favorite.add = wrappedAdd;
        }
        purgeGlobalFavoriteHistory();
    }

    /* =========================== Playback & Series ========================== */

    function getGlobalPlayerSetting() {
        var val = '';
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Storage) {
                if (typeof Lampa.Storage.field === 'function') {
                    val = Lampa.Storage.field('player');
                }
                if ((val === null || val === undefined || val === '') && typeof Lampa.Storage.get === 'function') {
                    val = Lampa.Storage.get('player', 'inner');
                }
            }
        } catch (e) {}
        var norm = trimStr(String(val === null || val === undefined ? '' : val)).toLowerCase();
        return norm || 'inner';
    }

    function isInnerPlayerSetting(p) {
        var v = trimStr(String(p === null || p === undefined ? '' : p)).toLowerCase();
        return v === '' || v === 'inner' || v === 'lampa' || v === 'ios';
    }

    function getYtDlpServer() {
        var raw = String(getSetting('aifilmflix_ytdlp_server', '') || '');
        var valid = isValidHttpUrl(raw);
        return valid ? valid.replace(/\/+$/, '') : '';
    }

    function getSettingPrebuf() {
        var raw = getSetting('aifilmflix_prebuf', '5');
        var n = parseInt(String(raw === null || raw === undefined ? '5' : raw), 10);
        if (n === 0 || n === 5 || n === 8) return n;
        return 5;
    }

    function getSubtitlePref() {
        var raw = trimStr(String(getSetting('aifilmflix_subtitle_lang', 'auto') || 'auto')).toLowerCase();
        if (!raw) return 'auto';
        return raw;
    }

    function isAndroidPlatform() {
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Platform && typeof Lampa.Platform.is === 'function') {
                if (Lampa.Platform.is('android')) return true;
            }
        } catch (e) {}
        try {
            var ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
            return /Android/i.test(ua);
        } catch (e2) {}
        return false;
    }

    function tryAndroidOpenYoutube(ytId) {
        if (!isYtIdValid(ytId)) return false;
        if (!isAndroidPlatform()) return false;
        var launch = '';
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Storage && Lampa.Storage.get) {
                launch = String(Lampa.Storage.get('player_launch_trailers', '') || '').toLowerCase();
            }
        } catch (e) {}
        if (launch === 'youtube' && typeof window !== 'undefined' && window.Android && typeof window.Android.openYoutube === 'function') {
            try {
                window.Android.openYoutube(ytId);
                return true;
            } catch (e2) {}
        }
        return false;
    }

    function getCurrentControllerName() {
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Controller && typeof Lampa.Controller.enabled === 'function') {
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

    function onAifYtApiReady() {
        if (typeof window !== 'undefined' && window.YT && typeof window.YT.Player === 'function') {
            yt_api_state = 'ready';
            flushYtApiCbs(null);
        }
    }

    function loadYouTubeIframeApi(cb) {
        if (typeof window !== 'undefined' && window.YT && typeof window.YT.Player === 'function') {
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
        var chainedReady = function () {
            if (typeof prevReady === 'function' && prevReady !== onAifYtApiReady && prevReady !== chainedReady) {
                try { prevReady(); } catch (e) {}
            }
            onAifYtApiReady();
        };
        chainedReady.__aifYtReady = true;
        window.onYouTubeIframeAPIReady = chainedReady;

        yt_api_poll = setInterval(function () {
            if (typeof window !== 'undefined' && window.YT && typeof window.YT.Player === 'function') {
                onAifYtApiReady();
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
                tag.referrerPolicy = 'no-referrer';
                try { if (typeof tag.setAttribute === 'function') tag.setAttribute('referrerpolicy', 'no-referrer'); } catch (erp) {}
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
        shieldDefineHiddenFlag(item, '_aifilmflix_shield');
        if (Array.isArray(item.playlist)) {
            for (var i = 0; i < item.playlist.length; i++) {
                var el = item.playlist[i];
                if (el && typeof el === 'object') {
                    shieldDefineHiddenFlag(el, '__advancedBufferLiveLike');
                    shieldDefineHiddenFlag(el, '_aifilmflix_shield');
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
        if (!v || !v.__aiff_shield_wrapped) return;
        try {
            if (v.__aiff_shield_origOwnDesc) {
                Object.defineProperty(v, 'currentTime', v.__aiff_shield_origOwnDesc);
            } else {
                delete v.currentTime;
            }
        } catch (e) {}
        try {
            delete v.__aiff_shield_wrapped;
            delete v.__aiff_shield_origOwnDesc;
        } catch (e2) {
            v.__aiff_shield_wrapped = false;
            v.__aiff_shield_origOwnDesc = null;
        }
    }

    function shieldWrapVideoCurrentTime(v) {
        if (!v || typeof v !== 'object' || v.__aiff_shield_wrapped) return false;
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
                            buffer_shield_last_blocked_ts = nowMs();
                            return;
                        }
                        var cur = origGet ? Number(origGet.call(this)) : Number(this && this._currentTime);
                        var target = Number(newTime);
                        if (this && !this.paused && isFinite(cur) && isFinite(target)) {
                            var delta = Math.abs(target - cur);
                            if (delta > 0.04 && delta < 1.8) {
                                buffer_shield_last_blocked_ts = nowMs();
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
            v.__aiff_shield_wrapped = true;
            v.__aiff_shield_origOwnDesc = origOwnDesc;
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
            if (typeof Lampa !== 'undefined' && Lampa.PlayerVideo && typeof Lampa.PlayerVideo.video === 'function') {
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
            if (typeof Lampa !== 'undefined' && Lampa.Player && typeof Lampa.Player.opened === 'function' && Lampa.Player.opened()) {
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
        if (typeof Lampa !== 'undefined' && Lampa.Storage && typeof Lampa.Storage.get === 'function' && !Lampa.Storage.get.__aiffBufferShieldWrapped) {
            var prevGet = Lampa.Storage.get;
            var wrappedGet = function (key) {
                var res = prevGet.apply(this, arguments);
                if (isBufferShieldActive() && typeof key === 'string' && !/^disable/i.test(key) && BUFFER_PLUGIN_KEY_RE.test(key)) {
                    return (typeof res === 'string') ? 'false' : false;
                }
                return res;
            };
            wrappedGet.__aiffBufferShieldWrapped = true;
            Lampa.Storage.get = wrappedGet;
        }

        if (!buffer_shield_listeners_bound && typeof Lampa !== 'undefined' && Lampa.Player && Lampa.Player.listener && typeof Lampa.Player.listener.follow === 'function') {
            buffer_shield_listeners_bound = true;
            try {
                Lampa.Player.listener.follow('start', function (data) {
                    if (data && data._aifilmflix_shield) {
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
                    if ((data && data._aifilmflix_shield) || buffer_shield_native_active) {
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
                if (typeof Lampa !== 'undefined' && Lampa.Controller && typeof Lampa.Controller.toggle === 'function') {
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
            if (!item) continue;
            var itemYt = isYtIdValid(item.ytId) ? String(item.ytId) : extractYtId(item.embed || item.src || '');
            if (!isYtIdValid(itemYt) || !isSafeKey(itemYt) || Object.prototype.hasOwnProperty.call(seen, itemYt)) continue;
            seen[itemYt] = true;
            if (itemYt === chosenId) chosenIdx = out.length;
            var fallbackThumb = 'https://i.ytimg.com/vi/' + itemYt + '/hqdefault.jpg';
            out.push({
                id: itemYt,
                ytId: itemYt,
                title: stripTags(item.title || item.name || MENU_TITLE) || MENU_TITLE,
                name: stripTags(item.title || item.name || MENU_TITLE) || MENU_TITLE,
                slug: String(item.slug || ''),
                creator: String(item.creator || ''),
                img: safeHttpUrl(item.img || item.poster || fallbackThumb) || fallbackThumb,
                poster: safeHttpUrl(item.poster || item.img || fallbackThumb) || fallbackThumb,
                background: safeHttpUrl(item.background || item.poster || fallbackThumb) || fallbackThumb
            });
        }
        if (chosenIdx === -1) {
            var cThumb = 'https://i.ytimg.com/vi/' + chosenId + '/hqdefault.jpg';
            out.unshift({
                id: chosenId,
                ytId: chosenId,
                title: stripTags(video.title || video.name || MENU_TITLE) || MENU_TITLE,
                name: stripTags(video.title || video.name || MENU_TITLE) || MENU_TITLE,
                slug: String(video.slug || ''),
                creator: String(video.creator || ''),
                img: safeHttpUrl(video.img || video.poster || cThumb) || cThumb,
                poster: safeHttpUrl(video.poster || video.img || cThumb) || cThumb,
                background: safeHttpUrl(video.background || video.poster || cThumb) || cThumb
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
            lastTouchTs = nowMs();
            fn(e);
        });
        addActiveListener(el, 'click', function (e) {
            if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
            if (nowMs() - lastTouchTs < 450) return;
            fn(e);
        });
    }

    function openCleanYtPlayer(video, list) {
        if (!video) return;
        var vidId = isYtIdValid(video.ytId) ? String(video.ytId) : extractYtId(video.embed || video.src || '');
        if (!isYtIdValid(vidId)) return;
        var normVideo = {};
        for (var vk in video) {
            if (Object.prototype.hasOwnProperty.call(video, vk) && isSafeKey(vk)) normVideo[vk] = video[vk];
        }
        normVideo.ytId = vidId;
        pushRecent(normVideo);

        var prevCtrl = active_yt_overlay ? active_yt_overlay.prevController : getCurrentControllerName();
        closeCleanYtOverlay(false);
        closeStrayLampaPlayerForOverlay();
        installBufferPluginShield();
        buffer_shield_overlay_active = true;

        var plInfo = normalizeCleanPlaylist(normVideo, list);
        var uiLang = getLampaLang();
        var subPref = getSubtitlePref();
        var ccEnabled = subPref !== 'off';
        var ccLang = (subPref === 'auto' || subPref === 'off' || !subPref) ? uiLang : subPref;
        var prebufSec = getSettingPrebuf();
        var seq = ++yt_overlay_seq;
        var elId = 'aif-yt-player-' + seq;
        var title = stripTags(normVideo.title || normVideo.name || MENU_TITLE) || MENU_TITLE;

        var overlay = document.createElement('div');
        overlay.className = 'aif-yt-overlay';

        var frame = document.createElement('div');
        frame.className = 'aif-yt-frame';

        var mount = document.createElement('div');
        mount.id = elId;
        frame.appendChild(mount);
        overlay.appendChild(frame);

        var statusEl = document.createElement('div');
        statusEl.className = 'aif-yt-status';
        statusEl.textContent = tr('aif_loading', 'Loading player...');
        overlay.appendChild(statusEl);

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'aif-yt-close';
        closeBtn.setAttribute('aria-label', tr('aif_close', 'Close'));
        closeBtn.textContent = '✕';
        overlay.appendChild(closeBtn);

        var centerBtn = document.createElement('button');
        centerBtn.type = 'button';
        centerBtn.className = 'aif-yt-center-btn';
        centerBtn.setAttribute('aria-label', 'Play / Pause');
        centerBtn.textContent = '▶';
        overlay.appendChild(centerBtn);

        var hudEl = document.createElement('div');
        hudEl.className = 'aif-yt-hud';

        var hudTitle = document.createElement('div');
        hudTitle.className = 'aif-yt-hud__title';
        hudTitle.textContent = title;
        hudEl.appendChild(hudTitle);

        var hudMeta = document.createElement('div');
        hudMeta.className = 'aif-yt-hud__meta';
        var metaLeft = document.createElement('span');
        metaLeft.textContent = '00:00 / 00:00';
        var metaRight = document.createElement('span');
        hudMeta.appendChild(metaLeft);
        hudMeta.appendChild(metaRight);
        hudEl.appendChild(hudMeta);

        var hudBarHit = document.createElement('div');
        hudBarHit.className = 'aif-yt-hud__bar-hit';
        var hudBar = document.createElement('div');
        hudBar.className = 'aif-yt-hud__bar';
        var hudBuf = document.createElement('div');
        hudBuf.className = 'aif-yt-hud__buf';
        var hudPos = document.createElement('div');
        hudPos.className = 'aif-yt-hud__pos';
        hudBar.appendChild(hudBuf);
        hudBar.appendChild(hudPos);
        hudBarHit.appendChild(hudBar);
        hudEl.appendChild(hudBarHit);

        var controlsRow = document.createElement('div');
        controlsRow.className = 'aif-yt-hud__controls';

        var rewBtn = document.createElement('button');
        rewBtn.type = 'button';
        rewBtn.className = 'aif-yt-hud__btn aif-yt-hud__btn--rew';
        rewBtn.textContent = tr('aif_rewind_15', '⏪ -15s');
        controlsRow.appendChild(rewBtn);

        var playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'aif-yt-hud__btn aif-yt-hud__btn--play';
        playBtn.textContent = '▶';
        controlsRow.appendChild(playBtn);

        var fwdBtn = document.createElement('button');
        fwdBtn.type = 'button';
        fwdBtn.className = 'aif-yt-hud__btn aif-yt-hud__btn--fwd';
        fwdBtn.textContent = tr('aif_forward_15', '+15s ⏩');
        controlsRow.appendChild(fwdBtn);

        var ccBtn = document.createElement('button');
        ccBtn.type = 'button';
        ccBtn.className = 'aif-yt-hud__btn aif-yt-hud__btn--cc' + (ccEnabled ? ' is-active' : '');
        ccBtn.textContent = 'CC';
        controlsRow.appendChild(ccBtn);

        var stopBtn = document.createElement('button');
        stopBtn.type = 'button';
        stopBtn.className = 'aif-yt-hud__btn aif-yt-hud__btn--stop';
        stopBtn.textContent = '■ ' + tr('aif_stop', 'Stop');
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
            lang: uiLang,
            ccLang: ccLang,
            subPref: subPref,
            ccEnabled: ccEnabled,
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
            var iw = (typeof window !== 'undefined' && window.innerWidth) || (document.documentElement && document.documentElement.clientWidth) || 1280;
            var ih = (typeof window !== 'undefined' && window.innerHeight) || (document.documentElement && document.documentElement.clientHeight) || 720;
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
            var ifr = frame.querySelector ? frame.querySelector('iframe') : null;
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
                statusEl.className = 'aif-yt-status is-hidden';
                statusEl.textContent = '';
            } else {
                statusEl.className = 'aif-yt-status';
                statusEl.textContent = text;
            }
        }

        function updateBadgeText() {
            var parts = [];
            if (session.state === 2 && !session.prebufRunning) {
                parts.push(tr('aif_paused', 'Paused'));
            }
            if (session.ccEnabled) {
                parts.push(tr('aif_cc_on', 'CC') + ': ' + String(session.ccLang || session.lang || 'en').toUpperCase());
            } else {
                parts.push(tr('aif_cc_off', 'CC: off'));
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
            hudEl.className = showChrome ? 'aif-yt-hud' : 'aif-yt-hud is-hidden';
            closeBtn.className = showChrome ? 'aif-yt-close' : 'aif-yt-close is-hidden';
            centerBtn.className = showCenter ? 'aif-yt-center-btn' : 'aif-yt-center-btn is-hidden';
        }

        function updateControlsState() {
            var icon = session.state === 1 ? '❚❚' : '▶';
            centerBtn.textContent = icon;
            playBtn.textContent = icon;
            ccBtn.className = 'aif-yt-hud__btn aif-yt-hud__btn--cc' + (session.ccEnabled ? ' is-active' : '');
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

            var startTs = nowMs();
            setStatus(tr('aif_buffering', 'Buffering...') + ' 0.0 / ' + session.prebufSec + ' ' + tr('aif_sec', 'sec'));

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
                var elapsed = nowMs() - startTs;
                var shown = Math.min(session.prebufSec, ahead);
                setStatus(tr('aif_buffering', 'Buffering...') + ' ' + shown.toFixed(1) + ' / ' + session.prebufSec + ' ' + tr('aif_sec', 'sec'));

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
            try {
                if (typeof Lampa !== 'undefined' && Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show(reasonText || tr('aif_yt_fallback', 'YouTube overlay unavailable — system player'));
                }
            } catch (en) {}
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
            if (typeof Lampa === 'undefined' || !Lampa.Controller) return;
            try {
                Lampa.Controller.add('aifilmflix_player', {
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
                        applyCaptions(session.player, session.ccLang, session.ccEnabled);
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
                Lampa.Controller.toggle('aifilmflix_player');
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
            applyCaptions(session.player, session.ccLang, session.ccEnabled);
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
            lastOverlayTouchTs = nowMs();
            handleBackdropTap(e);
        });
        addActiveListener(overlay, 'click', function (e) {
            if (e && e.target && e.target !== overlay) return;
            if (nowMs() - lastOverlayTouchTs < 450) return;
            handleBackdropTap(e);
        });

        applyCrop();
        session.resizeHandler = function () {
            if (!session.destroyed) applyCrop();
        };
        try { window.addEventListener('resize', session.resizeHandler); } catch (ew) {}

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
            if (err || typeof window === 'undefined' || !window.YT || typeof window.YT.Player !== 'function') {
                fallbackToNative(tr('aif_yt_fallback', 'YouTube overlay unavailable — system player'));
                return;
            }

            var vars = {
                autoplay: 1,
                controls: 0,
                hl: uiLang,
                cc_load_policy: ccEnabled ? 1 : 0,
                rel: 0,
                modestbranding: 1,
                playsinline: 1,
                enablejsapi: 1,
                iv_load_policy: 3,
                disablekb: 1
            };
            if (ccEnabled) {
                vars.cc_lang_pref = ccLang;
            }
            try {
                var proto = window.location && window.location.protocol;
                var orig = window.location && window.location.origin;
                if ((proto === 'http:' || proto === 'https:') && orig && orig !== 'null') {
                    vars.origin = orig;
                }
            } catch (eo) {}

            try {
                session.player = new window.YT.Player(elId, {
                    videoId: vidId,
                    width: '100%',
                    height: '100%',
                    playerVars: vars,
                    events: {
                        onReady: function () {
                            if (session.destroyed) return;
                            applyCrop();
                            if (session.ccEnabled) applyCaptions(session.player, session.ccLang, true);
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
                            if (session.ccEnabled) applyCaptions(session.player, session.ccLang, true);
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
                            if ((code === 101 || code === 150) && isTvOrAndroid() && typeof window !== 'undefined' && window.Android && typeof window.Android.openYoutube === 'function') {
                                var yid = session.video && session.video.ytId;
                                closeCleanYtOverlay(true);
                                if (yid) {
                                    try { window.Android.openYoutube(yid); return; } catch (ea) {}
                                }
                            }
                            fallbackToNative(tr('aif_yt_fallback', 'YouTube overlay unavailable — system player') + (code !== '' ? ' (' + code + ')' : ''));
                        }
                    }
                });
            } catch (ec) {
                fallbackToNative(tr('aif_yt_fallback', 'YouTube overlay unavailable — system player'));
            }
        });
    }

    function probeYtDlpHealth(server, callback) {
        var url = server + '/health';
        var done = false;
        function finish(ok) {
            if (done) return;
            done = true;
            callback(Boolean(ok));
        }
        var timer = setTimeout(function () { finish(false); }, 2500);
        if (isTvOrAndroid() && typeof Lampa !== 'undefined' && Lampa.Reguest) {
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
        if (!video) return;
        var id = isYtIdValid(video.ytId) ? String(video.ytId) : extractYtId(video.embed || video.src || '');
        if (!isYtIdValid(id)) return;
        var srv = isValidHttpUrl(server);
        srv = srv ? srv.replace(/\/+$/, '') : '';
        if (!srv) {
            playYoutubeHybrid(video, list, video, null);
            return;
        }
        if (nowMs() < play_lock_until) return;
        play_lock_until = nowMs() + 4000;
        pushRecent(video);

        var useLang = lang || getLampaLang();
        var subPref = getSubtitlePref();
        var maxH = getMaxHeightLimit();
        var codec = getEffectiveCodecMode();
        var title = stripTags(video.title || video.name || MENU_TITLE) || MENU_TITLE;
        var playUrl = srv + '/play?id=' + encodeURIComponent(id) +
            '&max_h=' + encodeURIComponent(String(maxH)) +
            '&lang=' + encodeURIComponent(useLang) +
            '&codec=' + encodeURIComponent(codec);
        var subsList = [];
        if (subPref !== 'off') {
            var subCode = (subPref === 'auto' || !subPref) ? String(useLang || 'en').toLowerCase().substring(0, 2) : String(subPref).toLowerCase().substring(0, 2);
            subsList.push({
                index: 0,
                label: subCode.toUpperCase() + ' (YT-DLP)',
                lang: subCode,
                url: srv + '/subtitles?id=' + encodeURIComponent(id) + '&lang=' + encodeURIComponent(subCode)
            });
            if (subCode !== 'en') {
                subsList.push({
                    index: 1,
                    label: 'EN (YT-DLP)',
                    lang: 'en',
                    url: srv + '/subtitles?id=' + encodeURIComponent(id) + '&lang=en'
                });
            }
        }

        function launch() {
            var playItem = {
                title: title,
                url: playUrl,
                subtitles: subsList,
                timeline: { hash: 'aifilmflix_' + id, title: title }
            };
            try {
                if (typeof Lampa !== 'undefined' && Lampa.Player && typeof Lampa.Player.play === 'function') {
                    if (subsList.length && Lampa.Player.listener && typeof Lampa.Player.listener.follow === 'function') {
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
                playYoutubeHybrid(video, list, video, null);
            }
        }

        if (isTvOrAndroid()) {
            probeYtDlpHealth(srv, function (healthy) {
                if (!healthy) {
                    play_lock_until = 0;
                    try {
                        if (typeof Lampa !== 'undefined' && Lampa.Noty && Lampa.Noty.show) {
                            Lampa.Noty.show(tr('aif_ytdlp_offline', 'yt-dlp server unavailable — trying fallback'));
                        }
                    } catch (en) {}
                    playYoutubeHybrid(video, list, video, null);
                    return;
                }
                launch();
            });
        } else {
            launch();
        }
    }

    function buildYoutubePlayItem(v) {
        if (!v) return null;
        var id = isYtIdValid(v.ytId) ? String(v.ytId) : extractYtId(v.embed || v.src || '');
        if (!isYtIdValid(id)) return null;
        var title = stripTags(v.title || v.name || MENU_TITLE) || MENU_TITLE;
        return markShieldedPlayData({
            title: title,
            subtitle: 'AIFilmFlix · YouTube',
            id: id,
            youtube: true,
            url: 'https://www.youtube.com/watch?v=' + id,
            thumbnail: 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg',
            timeline: { hash: 'aifilmflix_' + id, title: title }
        });
    }

    function playYoutubeNative(video, list) {
        if (!video) return;
        var vidId = isYtIdValid(video.ytId) ? String(video.ytId) : extractYtId(video.embed || video.src || '');
        if (!isYtIdValid(vidId)) return;
        if (nowMs() < play_lock_until) return;
        play_lock_until = nowMs() + 2000;
        pushRecent(video);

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
            if (typeof Lampa !== 'undefined' && Lampa.Player && typeof Lampa.Player.play === 'function') {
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
                if (typeof Lampa !== 'undefined' && Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show('YouTube player: ' + (e && e.message ? e.message : 'fallback'));
                }
            } catch (en) {}
        }
    }

    function playYoutubeHybrid(videoObj, playlistCards, card, watchMeta) {
        var ytId = videoObj && (isYtIdValid(videoObj.ytId) ? String(videoObj.ytId) : extractYtId(videoObj.embed || videoObj.src || ''));
        if (!isYtIdValid(ytId)) return;
        var title = stripTags((videoObj && (videoObj.title || videoObj.name)) || (watchMeta && watchMeta.title) || (card && card.title) || MENU_TITLE) || MENU_TITLE;
        resolveYoutube(ytId, {}, function (res) {
            if (res && res.url && res.mode !== 'watch_iframe' && typeof Lampa !== 'undefined' && Lampa.Player && Lampa.Player.play) {
                launchResolvedPlay(title, res, null, card || videoObj, watchMeta || {});
                return;
            }
            play_lock_until = 0;
            if (tryAndroidOpenYoutube(ytId)) return;
            openCleanYtPlayer(videoObj, playlistCards);
        });
    }

    function routeYoutubePlay(videoObj, playlistCards, card, watchMeta) {
        if (!videoObj) return;
        var ytId = isYtIdValid(videoObj.ytId) ? String(videoObj.ytId) : extractYtId(videoObj.embed || videoObj.src || '');
        if (!isYtIdValid(ytId)) return;
        videoObj.ytId = ytId;
        play_lock_until = 0;
        var playerSetting = getGlobalPlayerSetting();
        if (isInnerPlayerSetting(playerSetting)) {
            openCleanYtPlayer(videoObj, playlistCards);
            return;
        }
        var srv = getYtDlpServer();
        if (srv) {
            playViaYtDlpServer(videoObj, srv, getLampaLang(), playlistCards);
            return;
        }
        playYoutubeHybrid(videoObj, playlistCards, card, watchMeta);
    }

    function resolveMediaItem(item, callback) {
        item = item || {};
        var plat = String(item.platform || '').toLowerCase();
        var yt = item.ytId || extractYtId(item.embed || item.src || '');
        if (plat === 'youtube' || yt) {
            resolveYoutube(yt, {}, callback);
            return;
        }
        if (plat === 'vimeo' || String(item.embed || item.src || '').toLowerCase().indexOf('vimeo.com') >= 0) {
            resolveVimeo(item.vimeoId || item.embed || item.src || '', callback);
            return;
        }
        resolveUpload(item.src || item.embed || '', callback);
    }

    function buildQualityObject(res) {
        if (!res) return null;
        if (res.quality && typeof res.quality === 'object' && Object.prototype.toString.call(res.quality) !== '[object Array]') {
            return res.quality;
        }
        var qmap = res.qualityMap || res.quality || [];
        if (!qmap.length) return null;
        var out = {}, count = 0;
        for (var i = 0; i < qmap.length; i++) {
            if (qmap[i] && qmap[i].label && qmap[i].url) {
                out[qmap[i].label] = qmap[i].url;
                count++;
            }
        }
        return count > 0 ? out : null;
    }

    function launchResolvedPlay(title, res, playlistOpt, card, watchMeta) {
        if (res && res.url && res.mode !== 'watch_iframe' && typeof Lampa !== 'undefined' && Lampa.Player && Lampa.Player.play) {
            var playData = {
                title: title || MENU_TITLE,
                url: res.url,
                subtitles: res.subtitles || []
            };
            var qObj = buildQualityObject(res);
            if (qObj) playData.quality = qObj;

            markShieldedPlayData(playData);
            if (Array.isArray(playlistOpt)) {
                for (var pi = 0; pi < playlistOpt.length; pi++) {
                    markShieldedPlayData(playlistOpt[pi]);
                }
            }
            try {
                if (playlistOpt && playlistOpt.length > 1 && Lampa.Player.playlist) {
                    Lampa.Player.playlist(playlistOpt);
                } else if (Lampa.Player.playlist) {
                    Lampa.Player.playlist([playData]);
                }
                launchShieldedLampaPlayer(playData);
                return;
            } catch (e) {}
        }

        play_lock_until = 0;
        if (res && res.mode === 'watch_iframe') {
            var resPlat = String(res.platform || '').toLowerCase();
            var resYt = isYtIdValid(res.videoId) ? String(res.videoId) : extractYtId(res.embedUrl || '');
            if (resPlat === 'youtube' || (resPlat !== 'vimeo' && isYtIdValid(resYt) && String(res.embedUrl || '').toLowerCase().indexOf('vimeo.com') < 0)) {
                if (isYtIdValid(resYt)) {
                    if (tryAndroidOpenYoutube(resYt)) return;
                    var ytObj = {
                        ytId: resYt,
                        title: title || (watchMeta && watchMeta.title) || (card && card.title) || MENU_TITLE,
                        slug: (card && card.slug) || '',
                        creator: (watchMeta && watchMeta.creator) || (card && card.creator) || '',
                        poster: (card && (card.poster || card.img)) || '',
                        img: (card && (card.img || card.poster)) || ''
                    };
                    openCleanYtPlayer(ytObj, [ytObj]);
                    return;
                }
            }
        }
        if (res && res.embedUrl) {
            pushActivity({
                component: 'aifilmflix_watch',
                title: title || MENU_TITLE,
                card: card || {},
                watchData: watchMeta || {},
                embedUrl: res.embedUrl,
                url: '',
                page: 1
            });
            return;
        }
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Noty && Lampa.Noty.show) {
                Lampa.Noty.show(tr('aif_error', 'Failed to load stream'));
            }
        } catch (e2) {}
    }

    function playEpisodeDirect(card, ep, allEps, idx) {
        var epTitle = (card.title || MENU_TITLE) + ' · ' + (ep.title || (tr('aif_episode', 'Episode') + ' ' + (ep.ep || (idx + 1))));
        var epPlat = String(ep.platform || '').toLowerCase();
        var epRaw = String(ep.embed || ep.src || '').toLowerCase();
        var epYt = isYtIdValid(ep.ytId) ? String(ep.ytId) : extractYtId(ep.embed || ep.src || '');
        if (epPlat !== 'vimeo' && epRaw.indexOf('vimeo.com') < 0 && isYtIdValid(epYt)) {
            var epVideo = {
                ytId: epYt,
                title: epTitle,
                slug: card.slug || '',
                creator: card.creator || '',
                poster: card.poster || card.img || '',
                img: card.img || card.poster || ''
            };
            var epPlaylist = [];
            var srcEps = (allEps && allEps.length) ? allEps : [ep];
            for (var pi = 0; pi < srcEps.length; pi++) {
                var eItem = srcEps[pi];
                if (!eItem) continue;
                var ePlat = String(eItem.platform || '').toLowerCase();
                var eRaw = String(eItem.embed || eItem.src || '').toLowerCase();
                var eYt = isYtIdValid(eItem.ytId) ? String(eItem.ytId) : extractYtId(eItem.embed || eItem.src || '');
                if (ePlat === 'vimeo' || eRaw.indexOf('vimeo.com') >= 0 || !isYtIdValid(eYt)) continue;
                epPlaylist.push({
                    ytId: eYt,
                    title: (card.title || MENU_TITLE) + ' · ' + (eItem.title || (tr('aif_episode', 'Episode') + ' ' + (eItem.ep || (pi + 1)))),
                    slug: card.slug || '',
                    creator: card.creator || '',
                    poster: card.poster || card.img || '',
                    img: card.img || card.poster || ''
                });
            }
            routeYoutubePlay(epVideo, epPlaylist.length ? epPlaylist : [epVideo], card, { title: epTitle, creator: card.creator, genres: card.genres });
            return;
        }
        resolveMediaItem(ep, function (res) {
            var plist = [];
            for (var i = 0; i < allEps.length; i++) {
                (function (eItem, eIdx) {
                    var t = (card.title || MENU_TITLE) + ' · ' + (eItem.title || (tr('aif_episode', 'Episode') + ' ' + (eItem.ep || (eIdx + 1))));
                    plist.push({
                        title: t,
                        url: (eIdx === idx && res && res.url && res.mode !== 'watch_iframe') ? res.url : '',
                        subtitles: (eIdx === idx && res && res.subtitles) ? res.subtitles : [],
                        onPlay: eIdx === idx ? null : function () {
                            playEpisodeDirect(card, eItem, allEps, eIdx);
                        }
                    });
                })(allEps[i], i);
            }
            launchResolvedPlay(epTitle, res, plist, card, { title: epTitle, creator: card.creator, genres: card.genres });
        });
    }

    function openCardOrPlay(card) {
        card = card || {};
        if (nowMs() < play_lock_until) return;
        play_lock_until = nowMs() + 2500;

        var isSeries = Boolean(card.isSeries || card.kind === 'Series' ||
            (card.url && card.url.indexOf('/series/') >= 0) || card.epCount > 0);

        if (isSeries) {
            var sUrl = card.url && card.url.indexOf('/series/') >= 0
                ? card.url
                : (AIFILMFLIX_BASE + '/series/' + encodeURIComponent(card.slug || ''));
            netRequest(sUrl, { method: 'GET', cacheKey: 'series_' + (card.slug || sUrl) }, function (err, html) {
                play_lock_until = 0;
                var parsed = (!err && html) ? parseSeries(html, card.slug) : { episodes: [] };
                var eps = parsed.episodes || [];
                if (!eps.length) {
                    try { if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show(tr('aif_error', 'Failed to load stream')); } catch (e) {}
                    return;
                }
                eps.sort(function (a, b) { return (a.ep || 0) - (b.ep || 0); });
                pushRecent(card);

                if (eps.length === 1) {
                    playEpisodeDirect(card, eps[0], eps, 0);
                    return;
                }

                var items = [];
                for (var i = 0; i < eps.length; i++) {
                    var epLabel = tr('aif_episode', 'Episode') + ' ' + (eps[i].ep || (i + 1));
                    if (eps[i].title) epLabel += ' · ' + eps[i].title;
                    items.push({ title: epLabel, index: i, episode: eps[i] });
                }
                try {
                    Lampa.Select.show({
                        title: parsed.title || card.title || tr('aif_episodes', 'Episodes'),
                        items: items,
                        onSelect: function (sel) {
                            var idx = (sel && typeof sel.index === 'number') ? sel.index : 0;
                            try { Lampa.Controller.toggle('content'); } catch (e) {}
                            playEpisodeDirect(card, eps[idx], eps, idx);
                        },
                        onBack: function () {
                            try { Lampa.Controller.toggle('content'); } catch (e) {}
                        }
                    });
                } catch (e) {
                    playEpisodeDirect(card, eps[0], eps, 0);
                }
            });
            return;
        }

        pushRecent(card);
        var cardPlat = String(card.platform || '').toLowerCase();
        var cardRaw = String(card.embed || card.src || '').toLowerCase();
        var cardYt = isYtIdValid(card.ytId) ? String(card.ytId) : extractYtId(card.embed || card.src || '');
        if (cardPlat !== 'vimeo' && cardRaw.indexOf('vimeo.com') < 0 && isYtIdValid(cardYt)) {
            var directYtObj = {
                ytId: cardYt,
                title: card.title || MENU_TITLE,
                slug: card.slug || '',
                creator: card.creator || '',
                poster: card.poster || card.img || '',
                img: card.img || card.poster || ''
            };
            routeYoutubePlay(directYtObj, [directYtObj], card, card);
            return;
        }
        var wUrl = card.url || (AIFILMFLIX_BASE + '/watch/' + encodeURIComponent(card.slug || ''));
        netRequest(wUrl, { method: 'GET', cacheKey: 'watch_' + (card.slug || wUrl) }, function (err, html) {
            var watchData = (!err && html) ? parseWatch(html, card.slug) : {};
            var merged = {
                platform: watchData.platform || card.platform || '',
                ytId: watchData.ytId || card.ytId || '',
                vimeoId: watchData.vimeoId || '',
                embed: watchData.embed || card.embed || '',
                src: watchData.src || card.src || ''
            };
            var title = watchData.title || card.title || MENU_TITLE;
            var mPlat = String(merged.platform || '').toLowerCase();
            var mRaw = String(merged.embed || merged.src || '').toLowerCase();
            var mYt = isYtIdValid(merged.ytId) ? String(merged.ytId) : extractYtId(merged.embed || merged.src || '');
            if (mPlat !== 'vimeo' && mRaw.indexOf('vimeo.com') < 0 && isYtIdValid(mYt)) {
                var watchYtObj = {
                    ytId: mYt,
                    title: title,
                    slug: card.slug || '',
                    creator: watchData.creator || card.creator || '',
                    poster: card.poster || card.img || '',
                    img: card.img || card.poster || ''
                };
                routeYoutubePlay(watchYtObj, [watchYtObj], card, watchData);
                return;
            }
            resolveMediaItem(merged, function (res) {
                play_lock_until = 0;
                launchResolvedPlay(title, res, null, card, watchData);
            });
        });
    }

    /* =========================== Lampa UI Components ======================== */

    function pushActivity(o) {
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Activity && Lampa.Activity.push) {
                Lampa.Activity.push(o);
            }
        } catch (e) {}
    }

    function pushSection(mode, slug, title) {
        pushActivity({
            component: 'aifilmflix_section',
            title: title || MENU_TITLE,
            aif_mode: mode,
            aif_slug: slug || '',
            url: '',
            page: 1
        });
    }

    function openCatalog() {
        pushActivity({
            component: 'aifilmflix_main',
            title: tr('aif_title', MENU_TITLE),
            url: '',
            page: 1
        });
    }

    function startSearch() {
        if (typeof Lampa === 'undefined' || !Lampa.Input) return;
        Lampa.Input.edit({
            title: tr('aif_search', 'Search') + ' ' + MENU_TITLE,
            value: '',
            free: true,
            nosave: true
        }, function (value) {
            value = trimStr(value || '').slice(0, 64);
            if (!value) return;
            pushActivity({
                component: 'aifilmflix_search',
                title: tr('aif_search', 'Search') + ': ' + value,
                query: value,
                url: '',
                page: 1
            });
        });
    }

    function domOf(el) {
        if (!el) return null;
        if (el.nodeType) return el;
        if (el[0] && el[0].nodeType) return el[0];
        return null;
    }

    function addElClass(el, cls) {
        if (!el) return;
        if (el.classList) el.classList.add(cls);
        else el.className = (el.className ? el.className + ' ' : '') + cls;
    }

    var CardView = {
        onCreate: function () {
            var root = domOf(this.html);
            if (!root) return;
            addElClass(root, 'card--aifilmflix');
            var data = this.data || {};
            var view = root.querySelector('.card__view');
            if (view) {
                if (data.kind && !data.is_tile) {
                    var b = document.createElement('div');
                    b.className = 'card__aif-badge';
                    b.textContent = data.isSeries && data.epCount ? (data.epCount + ' ' + tr('aif_episodes', 'Episodes')) : data.kind;
                    view.appendChild(b);
                }
                if (data.score) {
                    var s = document.createElement('div');
                    s.className = 'card__aif-score';
                    s.textContent = String(data.score);
                    view.appendChild(s);
                }
                var ytId = data.ytId || extractYtId(data.embed || data.src || '');
                if (!data.is_tile && !data.is_search && !data.is_creator && ytId &&
                    getSetting('aifilmflix_audio_badge', 'auto') !== '0') {
                    var cached = getCachedAudioLangs(ytId);
                    if (cached && cached.length) renderAudioBadge(root, cached);
                }
            }
        }
    };

    function setupCard(card, video) {
        video = video || {};
        if (video.is_search) {
            card.use({
                onCreate: function () {
                    var root = domOf(this.html);
                    if (!root) return;
                    addElClass(root, 'card--aifilmflix');
                    addElClass(root, 'card--aif-tile');
                    addElClass(root, 'card--aif-search');
                    var view = root.querySelector('.card__view');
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
        if (video.is_tile) {
            card.use({
                onCreate: function () {
                    var root = domOf(this.html);
                    if (!root) return;
                    addElClass(root, 'card--aifilmflix');
                    addElClass(root, 'card--aif-tile');
                    var view = root.querySelector('.card__view');
                    if (view) {
                        var lbl = document.createElement('div');
                        lbl.className = 'card__aif-tile-lbl';
                        lbl.textContent = video.title || '';
                        view.appendChild(lbl);
                    }
                },
                onEnter: function () {
                    if (video.aif_mode === 'genre') {
                        pushSection('genre', video.aif_slug, video.title);
                    } else if (video.aif_mode) {
                        pushSection(video.aif_mode, video.aif_slug || '', video.title);
                    }
                }
            });
            return;
        }
        if (video.is_creator) {
            card.use({
                onCreate: function () {
                    var root = domOf(this.html);
                    if (!root) return;
                    addElClass(root, 'card--aifilmflix');
                    var view = root.querySelector('.card__view');
                    if (view && video.count) {
                        var b = document.createElement('div');
                        b.className = 'card__aif-badge';
                        b.textContent = String(video.count);
                        view.appendChild(b);
                    }
                },
                onEnter: function () {
                    pushSection('creator', video.slug, video.name || video.title);
                }
            });
            return;
        }
        card.use(CardView);
        card.use({
            onEnter: function () { openCardOrPlay(video); },
            onFocus: function () {
                var bg = getCardPoster(video, true);
                if (bg && typeof Lampa !== 'undefined' && Lampa.Background && Lampa.Background.change) {
                    Lampa.Background.change(bg);
                }
                var root = domOf(this.html);
                var ytId = video.ytId || extractYtId(video.embed || video.src || '');
                if (ytId && isAudioBadgeEnabled()) {
                    var cached = getCachedAudioLangs(ytId);
                    if (cached !== null) {
                        if (cached.length) renderAudioBadge(root, cached);
                        else clearAudioBadge(root);
                    } else {
                        scheduleAudioProbe(ytId, root);
                    }
                }
            },
            onBlur: function () {
                cancelAudioProbe();
            }
        });
    }

    function setupLine(line) {
        line.use({
            onMore: function (data) {
                if (data && data.more) {
                    pushSection(data.more.mode || 'genre', data.more.slug || '', data.title);
                }
            },
            onInstance: setupCard
        });
    }

    function genreSlugFromMore(moreUrl) {
        if (!moreUrl) return { mode: 'new', slug: '' };
        var gi = moreUrl.indexOf('/genre/');
        if (gi >= 0) {
            var s = moreUrl.slice(gi + 7);
            var q = s.indexOf('?');
            if (q >= 0) s = s.slice(0, q);
            return { mode: 'genre', slug: s };
        }
        if (moreUrl.indexOf('/features') >= 0) return { mode: 'features', slug: '' };
        if (moreUrl.indexOf('/series') >= 0) return { mode: 'series', slug: '' };
        if (moreUrl.indexOf('/creators') >= 0) return { mode: 'creators', slug: '' };
        return { mode: 'new', slug: '' };
    }

    function cleanupComponentDom(comp) {
        try {
            var root = comp && typeof comp.render === 'function' ? domOf(comp.render(true)) : null;
            if (root) {
                var imgs = root.querySelectorAll('img');
                for (var i = 0; i < imgs.length; i++) {
                    try { imgs[i].src = ''; imgs[i].removeAttribute('src'); } catch (e) {}
                }
            }
        } catch (e2) {}
    }

    function CatalogPage(object) {
        var queue = [];
        var comp = Lampa.Maker.make('Main', object);
        var mods = getCardModules();

        function navRow() {
            return {
                title: MENU_TITLE,
                results: [
                    { id: 'aif_search', is_search: true, title: tr('aif_search', 'Search'), name: tr('aif_search', 'Search'), params: { module: mods } },
                    { id: 'aif_nav_genres', is_tile: true, aif_mode: 'genres_index', title: tr('aif_genres', 'Genres'), name: tr('aif_genres', 'Genres'), params: { module: mods } },
                    { id: 'aif_nav_series', is_tile: true, aif_mode: 'series', title: tr('aif_series', 'Series'), name: tr('aif_series', 'Series'), params: { module: mods } },
                    { id: 'aif_nav_creators', is_tile: true, aif_mode: 'creators', title: tr('aif_creators', 'Creators'), name: tr('aif_creators', 'Creators'), params: { module: mods } },
                    { id: 'aif_nav_new', is_tile: true, aif_mode: 'new', title: tr('aif_new', 'New'), name: tr('aif_new', 'New'), params: { module: mods } }
                ],
                params: { items: { mapping: 'line' } }
            };
        }

        function loadGenreBatch(defs, done) {
            if (!defs || !defs.length) { done([]); return; }
            var lines = new Array(defs.length);
            var pending = defs.length;
            var finished = false;
            var maxPerRow = getMaxCardsPerRow();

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
                    var url = AIFILMFLIX_BASE + '/genre/' + encodeURIComponent(def.slug);
                    netRequest(url, { method: 'GET', cacheKey: 'genre_' + def.slug }, function (err, html) {
                        if (!err && html) {
                            var parsed = parseGenre(html, def.slug, 0, maxPerRow, false);
                            if (parsed.cards && parsed.cards.length) {
                                lines[idx] = {
                                    title: tr(def.key, def.fallback),
                                    results: parsed.cards,
                                    total_pages: parsed.hasMore ? 2 : 1,
                                    more: { mode: 'genre', slug: def.slug },
                                    params: { items: { mapping: 'line' } }
                                };
                            }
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
                this.activity.loader(true);
                queue = GENRES_LIST.slice();

                var rows = [navRow()];
                var recent = getRecentCards();
                if (recent.length) {
                    rows.push({
                        title: tr('aif_recent', 'Recently Watched'),
                        results: recent,
                        total_pages: 1,
                        more: { mode: 'recent', slug: '' },
                        params: { items: { mapping: 'line' } }
                    });
                }

                netRequest(AIFILMFLIX_BASE + '/', { method: 'GET', cacheKey: 'site_home' }, function (err, html) {
                    self.activity.loader(false);
                    var maxPerRow = getMaxCardsPerRow();
                    var shelves = (!err && html) ? parseHome(html, maxPerRow, false) : [];
                    for (var i = 0; i < shelves.length; i++) {
                        var sh = shelves[i];
                        if (!sh || !sh.cards || !sh.cards.length) continue;
                        var mInfo = genreSlugFromMore(sh.more);
                        rows.push({
                            title: sh.title || tr('aif_featured', 'Featured'),
                            results: sh.cards,
                            total_pages: sh.more ? 2 : 1,
                            more: mInfo,
                            params: { items: { mapping: 'line' } }
                        });
                    }
                    if (shelves.length) {
                        self.build(rows);
                    } else {
                        loadGenreBatch(queue.splice(0, 3), function (gLines) {
                            self.build(rows.concat(gLines));
                        });
                    }
                });
            },
            onNext: function (resolve, reject) {
                if (!queue.length) { reject(); return; }
                var nextDefs = queue.splice(0, 3);
                loadGenreBatch(nextDefs, function (lines) {
                    if (lines.length) resolve(lines);
                    else if (queue.length) {
                        loadGenreBatch(queue.splice(0, 3), function (moreLines) {
                            if (moreLines.length) resolve(moreLines);
                            else reject();
                        });
                    } else {
                        reject();
                    }
                });
            },
            onInstance: setupLine,
            onDestroy: function () {
                clearTrackedTimers();
                clearNetCache();
                cleanupYoutube();
                clearAudioProbeState(true);
                cleanupComponentDom(this);
            }
        });

        return comp;
    }

    function bindCategoryScroll(comp, loadFn, state, onCleanup) {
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
            onInstance: setupCard,
            onDestroy: function () {
                if (typeof onCleanup === 'function') onCleanup();
                clearTrackedTimers();
                clearNetCache();
                cleanupYoutube();
                clearAudioProbeState(true);
                cleanupComponentDom(this);
            }
        });
    }

    function SectionPage(object) {
        object = object || {};
        object.params = { items: { cols: 4 } };
        var comp = Lampa.Maker.make('Category', object, function (mod) {
            if (mod && mod.MASK && mod.MASK.base && typeof mod.toggle === 'function') {
                return mod.toggle(mod.MASK.base, 'Pagination');
            }
        });

        var mode = object.aif_mode || 'new';
        var slug = object.aif_slug || '';
        if (object.url && !object.aif_mode) {
            var u = String(object.url);
            var baseName = u.split('?')[0];
            mode = baseName || 'new';
            var qi = u.indexOf('slug=');
            if (qi >= 0) {
                var rest = u.slice(qi + 5);
                var amp = rest.indexOf('&');
                slug = decodeURIComponent(amp >= 0 ? rest.slice(0, amp) : rest);
            }
        }

        var state = { currentPage: 1, hasMore: true, loading: false };
        var perPage = 20;
        var cachedHtml = null;

        function buildGenreIndexCards() {
            var out = [], mods = getCardModules();
            for (var i = 0; i < GENRES_LIST.length; i++) {
                var g = GENRES_LIST[i];
                out.push({
                    id: 'aif_g_' + g.slug,
                    is_tile: true,
                    aif_mode: 'genre',
                    aif_slug: g.slug,
                    title: tr(g.key, g.fallback),
                    name: tr(g.key, g.fallback),
                    params: { module: mods }
                });
            }
            return out;
        }

        function targetForMode() {
            if (mode === 'genre' && slug) return { url: AIFILMFLIX_BASE + '/genre/' + encodeURIComponent(slug), key: 'genre_' + slug };
            if (mode === 'features') return { url: AIFILMFLIX_BASE + '/features', key: 'site_features' };
            if (mode === 'series') return { url: AIFILMFLIX_BASE + '/series', key: 'site_series' };
            if (mode === 'creators') return { url: AIFILMFLIX_BASE + '/creators', key: 'site_creators' };
            if (mode === 'creator' && slug) return { url: AIFILMFLIX_BASE + '/creators/' + encodeURIComponent(slug), key: 'creator_' + slug };
            return { url: AIFILMFLIX_BASE + '/new', key: 'site_new' };
        }

        function loadChunk(done, fail) {
            if (state.loading || !state.hasMore) { fail(); return; }
            state.loading = true;
            var pageToLoad = state.currentPage;
            var offset = (pageToLoad - 1) * perPage;

            if (mode === 'genres_index') {
                state.loading = false;
                state.hasMore = false;
                done({ results: buildGenreIndexCards(), total_pages: 1 });
                return;
            }
            if (mode === 'recent') {
                var rec = getRecentCards();
                state.loading = false;
                state.hasMore = false;
                if (!rec.length) { fail(); return; }
                done({ results: rec, total_pages: 1 });
                return;
            }

            function processHtml(html) {
                state.loading = false;
                if (!html) { state.hasMore = false; fail(); return; }
                cachedHtml = html;

                if (mode === 'creators') {
                    var creators = parseCreators(html, offset, perPage);
                    var mods = getCardModules();
                    for (var i = 0; i < creators.length; i++) {
                        creators[i].is_creator = true;
                        creators[i].img = creators[i].poster;
                        creators[i].params = { module: mods };
                    }
                    if (!creators.length) { state.hasMore = false; fail(); return; }
                    state.currentPage = pageToLoad + 1;
                    state.hasMore = creators.length >= perPage;
                    done({ results: creators, total_pages: state.hasMore ? 1000 : pageToLoad });
                    return;
                }

                var parsed = parseGenre(html, slug || mode, offset, perPage, false);
                if (!parsed.cards || !parsed.cards.length) { state.hasMore = false; fail(); return; }
                state.currentPage = pageToLoad + 1;
                state.hasMore = parsed.hasMore;
                done({ results: parsed.cards, total_pages: state.hasMore ? 1000 : pageToLoad });
            }

            var pause = pageToLoad > 1 ? SCROLL_PAUSE_MS : 0;
            trackTimer(setTimeout(function () {
                if (cachedHtml) { processHtml(cachedHtml); return; }
                var t = targetForMode();
                netRequest(t.url, { method: 'GET', cacheKey: t.key }, function (err, html) {
                    if (err || !html) {
                        state.loading = false;
                        state.hasMore = false;
                        fail();
                        return;
                    }
                    processHtml(html);
                });
            }, pause));
        }

        bindCategoryScroll(comp, loadChunk, state, function () { cachedHtml = null; });
        return comp;
    }

    function SearchPage(object) {
        var comp = Lampa.Maker.make('Category', object);
        comp.use({
            onCreate: function () {
                var self = this;
                this.activity.loader(true);
                searchLocalAndSite(object.query, 40, false, function (err, cards) {
                    self.activity.loader(false);
                    if (!err && cards && cards.length) self.build({ results: cards, total_pages: 1 });
                    else self.empty();
                });
            },
            onInstance: setupCard,
            onDestroy: function () {
                if (typeof onCleanup === 'function') onCleanup();
                clearTrackedTimers();
                clearNetCache();
                cleanupYoutube();
                clearAudioProbeState(true);
                cleanupComponentDom(this);
            }
        });
        return comp;
    }

    /* =========================== WatchPage (Iframe) ========================= */

    function WatchPage(object) {
        this.html = document.createElement('div');
        this.html.className = 'aif-watch';
        this.iframe = null;
        this.object = object || {};
    }

    WatchPage.prototype.create = function () {
        var self = this;
        var card = this.object.card || {};
        var watch = this.object.watchData || {};

        var inner = document.createElement('div');
        inner.className = 'aif-watch__inner';

        var bar = document.createElement('div');
        bar.className = 'aif-watch__bar';

        var backBtn = document.createElement('div');
        backBtn.className = 'aif-watch__btn selector';
        backBtn.textContent = tr('aif_back', 'Back');
        backBtn.addEventListener('click', function () {
            try { Lampa.Activity.backward(); } catch (e) {}
        });
        bar.appendChild(backBtn);
        inner.appendChild(bar);

        var playerBox = document.createElement('div');
        playerBox.className = 'aif-watch__player';
        var iframe = document.createElement('iframe');
        iframe.setAttribute('allowfullscreen', 'true');
        iframe.setAttribute('allow', 'autoplay; fullscreen; encrypted-media; picture-in-picture');
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        try { iframe.referrerPolicy = 'strict-origin-when-cross-origin'; } catch (e) {}

        var rawUrl = this.object.embedUrl || watch.embed || watch.src || card.embed || card.src || '';
        var safeEmbed = safeHttpUrl(rawUrl) || 'about:blank';
        iframe.src = safeEmbed;
        this.iframe = iframe;
        playerBox.appendChild(iframe);
        inner.appendChild(playerBox);

        var titleEl = document.createElement('div');
        titleEl.className = 'aif-watch__title';
        titleEl.textContent = watch.title || card.title || this.object.title || MENU_TITLE;
        inner.appendChild(titleEl);

        var metaParts = [];
        if (watch.creator || card.creator) metaParts.push(watch.creator || card.creator);
        var gStr = joinGenres(watch.genres && watch.genres.length ? watch.genres : card.genres);
        if (gStr) metaParts.push(gStr);
        if (watch.score || card.score) metaParts.push('★ ' + (watch.score || card.score));
        if (metaParts.length) {
            var metaEl = document.createElement('div');
            metaEl.className = 'aif-watch__meta';
            metaEl.textContent = metaParts.join(' · ');
            inner.appendChild(metaEl);
        }

        if (watch.description) {
            var descEl = document.createElement('div');
            descEl.className = 'aif-watch__desc';
            descEl.textContent = watch.description;
            inner.appendChild(descEl);
        }

        var hintEl = document.createElement('div');
        hintEl.className = 'aif-watch__hint';
        hintEl.textContent = tr('aif_iframe_hint', 'Use player settings to switch audio or subtitles');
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
        try { if (this.activity && this.activity.loader) this.activity.loader(false); } catch (e2) {}
    };

    WatchPage.prototype.start = function () {
        try {
            Lampa.Controller.add('content', {
                toggle: function () {},
                back: function () { Lampa.Activity.backward(); }
            });
            Lampa.Controller.toggle('content');
        } catch (e) {}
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
    WatchPage.prototype.stop = function () {};
    WatchPage.prototype.destroy = function () {
        this.killFrame();
        clearTrackedTimers();
        clearNetCache();
        cleanupYoutube();
        clearAudioProbeState(true);
    };
    WatchPage.prototype.render = function (js) {
        return js ? this.html : $(this.html);
    };

    /* =========================== Search Source & Menu ======================= */

    function installSearchProtection() {
        if (typeof Lampa === 'undefined' || !Lampa.Search) return;
        function normalize(source) {
            if (!source || typeof source !== 'object') return source;
            if (!source.params || typeof source.params !== 'object') source.params = {};
            if (typeof source.search === 'function' && !source.onSearch) source.onSearch = source.search;
            return source;
        }
        if (typeof Lampa.Search.addSource === 'function' && !Lampa.Search.addSource.__aifGuard) {
            var orig = Lampa.Search.addSource;
            var wrapped = function (source) {
                normalize(source);
                return orig.apply(this, arguments);
            };
            wrapped.__aifGuard = true;
            Lampa.Search.addSource = wrapped;
        }
    }

    function addSearchSource() {
        installSearchProtection();
        if (typeof Lampa === 'undefined' || !Lampa.Search || !Lampa.Search.addSource) return;
        var title = tr('aif_title', MENU_TITLE);
        var reqSeq = 0;

        Lampa.Search.addSource({
            title: title,
            params: {
                save: true,
                lazy: true,
                start_typing: tr('aif_search_hint', 'Search AI films on AIFilmFlix (English)'),
                nofound: tr('aif_search_empty', 'Nothing found')
            },
            search: function (params, oncomplite) {
                var q = trimStr((params && params.query) ? String(params.query) : '').slice(0, 64);
                var seq = ++reqSeq;
                if (!q) { oncomplite([]); return; }
                searchLocalAndSite(q, 20, false, function (err, cards) {
                    if (seq !== reqSeq) return;
                    if (err || !cards || !cards.length) { oncomplite([]); return; }
                    oncomplite([{ title: title, results: cards, total: cards.length, total_pages: 1 }]);
                });
            },
            onCancel: function () { reqSeq++; },
            onMore: function (params, close) { if (close) close(); },
            onBack: function () {},
            onSelect: function (params, close) {
                if (close) close();
                if (params && params.element) openCardOrPlay(params.element);
            }
        });
    }

    function addMenu() {
        if (typeof Lampa === 'undefined' || !Lampa.Menu || !Lampa.Menu.addButton) return;
        var title = tr('aif_title', MENU_TITLE);
        try {
            var sort = Lampa.Storage.get('menu_sort', []);
            if (Object.prototype.toString.call(sort) === '[object Array]') {
                if (sort.indexOf(title) < 0) {
                    sort.push(title);
                    Lampa.Storage.set('menu_sort', sort);
                }
            }
        } catch (e) {}
        Lampa.Menu.addButton(ICON_MENU, title, openCatalog);
    }

    function addSettings() {
        if (typeof Lampa === 'undefined' || !Lampa.SettingsApi) return;
        var C = PLUGIN_NAME;
        try {
            Lampa.SettingsApi.addComponent({
                component: C,
                name: tr('aif_title', MENU_TITLE),
                icon: ICON_MENU
            });
        } catch (e) {}

        var params = [
            ['aifilmflix_vertical_hidden', 'aif_vertical_hidden', 'aif_vertical_descr', 'trigger', '', true],
            ['aifilmflix_codec_mode', 'aif_codec_mode', 'aif_codec_descr', 'select', {
                'auto': tr('aif_auto', 'Auto'),
                'compat': tr('aif_compat', 'Compatible (H.264)'),
                'all': tr('aif_all', 'All (4K AV1/VP9)')
            }, 'auto'],
            ['aifilmflix_max_quality', 'aif_max_quality', 'aif_max_quality_descr', 'select', {
                'auto': tr('aif_auto', 'Auto'),
                '2160': '2160p (4K)',
                '1080': '1080p',
                '720': '720p',
                '360': '360p'
            }, 'auto'],
            ['aifilmflix_poster_quality', 'aif_poster_quality', 'aif_poster_descr', 'select', {
                'auto': tr('aif_auto', 'Auto'),
                'mqdefault': 'mqdefault (320x180)',
                'hqdefault': 'hqdefault (480x360)'
            }, 'auto'],
            ['aifilmflix_audio_lang', 'aif_audio_lang', 'aif_audio_descr', 'select', {
                'ru': 'Русский',
                'uk': 'Українська',
                'en': 'English',
                'original': tr('aif_original', 'Original')
            }, 'ru'],
            ['aifilmflix_audio_badge', 'aif_audio_badge', 'aif_audio_badge_descr', 'select', {
                'auto': tr('aif_auto', 'Auto'),
                '1': tr('aif_on', 'On'),
                '0': tr('aif_off', 'Off')
            }, 'auto'],
            ['aifilmflix_subtitle_lang', 'aif_subtitle_lang', 'aif_subtitle_descr', 'select', {
                'auto': tr('aif_auto', 'Auto'),
                'ru': 'Русский',
                'uk': 'Українська',
                'be': 'Беларуская',
                'en': 'English',
                'off': tr('aif_off', 'Off')
            }, 'auto'],
            ['aifilmflix_prebuf', 'aif_prebuf_name', 'aif_prebuf_descr', 'select', {
                '0': tr('aif_prebuf_0', 'Off (0 sec)'),
                '5': tr('aif_prebuf_5', '5 sec'),
                '8': tr('aif_prebuf_8', '8 sec')
            }, '5'],
            ['aifilmflix_ytdlp_server', 'aif_ytdlp_name', 'aif_ytdlp_descr', 'input', '', ''],
            ['aifilmflix_max_cards_row', 'aif_max_cards_row', 'aif_max_cards_descr', 'select', {
                'auto': tr('aif_auto', 'Auto'),
                '12': '12',
                '15': '15'
            }, 'auto'],
            ['aifilmflix_proxy_enabled', 'aif_proxy_enabled', 'aif_proxy_enabled_descr', 'trigger', '', true],
            ['aifilmflix_proxy', 'aif_proxy', 'aif_proxy_descr', 'input', '', ''],
            ['aifilmflix_gateway_api', 'aif_gateway_api', 'aif_gateway_descr', 'input', '', ''],
            ['aifilmflix_hls_api', 'aif_hls_api', 'aif_hls_descr', 'input', '', '']
        ];

        for (var i = 0; i < params.length; i++) {
            var p = params[i];
            try {
                Lampa.SettingsApi.addParam({
                    component: C,
                    param: { name: p[0], type: p[3], values: p[4], default: p[5] },
                    field: { name: tr(p[1]), description: tr(p[2], '') }
                });
            } catch (e2) {}
        }
    }

    function clearAll() {
        closeCleanYtOverlay(false);
        clearTrackedTimers();
        clearNetCache();
        cleanupYoutube();
        clearAudioProbeState(true);
        play_lock_until = 0;
    }

    function destroyUI() {
        clearAll();
        try {
            if (typeof Lampa !== 'undefined' && Lampa.Activity && Lampa.Activity.active) {
                var act = Lampa.Activity.active();
                if (act && act.component && String(act.component).indexOf('aifilmflix_') === 0) {
                    Lampa.Activity.backward();
                }
            }
        } catch (e) {}
    }

    /* =========================== Lifecycle & Adapter ======================== */

    function init() {
        if (typeof Lampa !== 'undefined' && Lampa.Lang && Lampa.Lang.add) {
            try { Lampa.Lang.add(LANG); } catch (e) {}
        }
        isolateHistory();
        installBufferPluginShield();
        setTimeout(function () {
            isolateHistory();
            installBufferPluginShield();
        }, 2500);

        if (typeof document !== 'undefined' && document.head) {
            var style = document.createElement('style');
            style.textContent = STYLE;
            document.head.appendChild(style);
        }

        if (typeof Lampa !== 'undefined' && Lampa.Component && Lampa.Component.add) {
            Lampa.Component.add('aifilmflix_main', CatalogPage);
            Lampa.Component.add('aifilmflix_section', SectionPage);
            Lampa.Component.add('aifilmflix_search', SearchPage);
            Lampa.Component.add('aifilmflix_watch', WatchPage);
        }

        addMenu();
        addSettings();
        addSearchSource();
    }

    function start() {
        if (typeof window === 'undefined') return;
        if (!window.Lampa || !Lampa.Listener || !Lampa.Maker) {
            setTimeout(start, 50);
            return;
        }
        if (window.appready) {
            init();
            return;
        }
        Lampa.Listener.follow('app', function (e) {
            if (e && e.type === 'ready') init();
        });
    }

    if (typeof window !== 'undefined') {
        window[WINDOW_ADAPTER] = {
            version: PLUGIN_VERSION,
            svc: PLUGIN_NAME,
            SETTING_KEYS: SETTING_KEYS,
            GENRES_LIST: GENRES_LIST,
            tr: tr,
            addLang: addLang,
            getSetting: getSetting,
            getCardPoster: getCardPoster,
            isSafeKey: isSafeKey,
            safeJsonParse: safeJsonParse,
            isPrivateOrLocalHost: isPrivateOrLocalHost,
            safeHttpUrl: safeHttpUrl,
            isAllowedHost: isAllowedHost,
            isTvOrAndroid: isTvOrAndroid,
            netRequest: netRequest,
            createCardItem: createCardItem,
            filterCards: filterCards,
            parseHome: parseHome,
            parseGenre: parseGenre,
            parseSeries: parseSeries,
            parseWatch: parseWatch,
            parseCreators: parseCreators,
            searchLocalAndSite: searchLocalAndSite,
            extractYtId: extractYtId,
            isLegacyTv: isLegacyTv,
            getEffectiveCodecMode: getEffectiveCodecMode,
            getMaxHeightLimit: getMaxHeightLimit,
            getMaxCardsPerRow: getMaxCardsPerRow,
            selectAudioTrack: selectAudioTrack,
            buildDashMpdBlobUrl: buildDashMpdBlobUrl,
            extractYoutubeSubtitles: extractYoutubeSubtitles,
            resolveYoutube: resolveYoutube,
            resolveVimeo: resolveVimeo,
            resolveUpload: resolveUpload,
            fallbackWatchPage: fallbackWatchPage,
            pushRecent: pushRecent,
            getRecentCards: getRecentCards,
            openCardOrPlay: openCardOrPlay,
            playEpisodeDirect: playEpisodeDirect,
            launchResolvedPlay: launchResolvedPlay,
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
            playViaYtDlpServer: playViaYtDlpServer,
            openCleanYtPlayer: openCleanYtPlayer,
            closeCleanYtOverlay: closeCleanYtOverlay,
            extractAudioLangs: extractAudioLangs,
            getCachedAudioLangs: getCachedAudioLangs,
            setCachedAudioLangs: setCachedAudioLangs,
            isAudioBadgeEnabled: isAudioBadgeEnabled,
            getTargetBadgeLang: getTargetBadgeLang,
            probeCardAudioLang: probeCardAudioLang,
            scheduleAudioProbe: scheduleAudioProbe,
            cancelAudioProbe: cancelAudioProbe,
            clearAudioProbeState: clearAudioProbeState,
            renderAudioBadge: renderAudioBadge,
            clearAudioBadge: clearAudioBadge,
            tripAudioBreaker: tripAudioBreaker,
            destroyUI: destroyUI,
            clearAll: clearAll
        };
    }

    try { installSearchProtection(); } catch (e) {}
    start();
})();
