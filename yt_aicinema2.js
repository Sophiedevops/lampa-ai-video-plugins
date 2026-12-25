(function () {
    'use strict';

    if (window.yt_aicinema2_lampa_plugin) return;
    window.yt_aicinema2_lampa_plugin = true;

    var PLUGIN_VERSION = '2.1.0';
    var SVC_NAME = 'yt_aicinema2';
    var MENU_TITLE = 'AI Cinema YT 2';
    var HISTORY_SOURCE = 'yt_aicinema2';
    var RECENT_KEY = 'yt_aic2_recent_v1';
    var RECENT_LIMIT = 20;
    var DYN_WL_KEY = 'yt_aic2_dyn_wl_v1';
    var DYN_WL_LIMIT = 60;
    var DYN_BL_KEY = 'yt_aic2_dyn_bl_v1';
    var DYN_BL_LIMIT = 120;
    var SHELF_CACHE_KEY = 'yt_aic2_shelf_cache_v3';
    var SHELF_CACHE_LIMIT = 18;
    var SHELF_CACHE_TTL = 6 * 60 * 60 * 1000;
    var META_CACHE_KEY = 'yt_aic2_meta_cache_v1';
    var META_CACHE_LIMIT = 80;
    var META_CACHE_TTL = 24 * 60 * 60 * 1000;

    var YT_SEARCH_URL = 'https://www.youtube.com/youtubei/v1/search?prettyPrint=false';
    var YT_BROWSE_URL = 'https://www.youtube.com/youtubei/v1/browse?prettyPrint=false';
    var YT_PLAYER_URL = 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false';
    var CATALOG_URLS = [
        'https://cdn.jsdelivr.net/gh/Sophiedevops/lampa-ai-video-plugins@main/yt_aicinema_catalog.json',
        'https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/yt_aicinema_catalog.json'
    ];
    var CATALOG_CACHE_KEY = 'yt_aic2_cdn_cat_v1';
    var CATALOG_CACHE_TTL = 2 * 60 * 60 * 1000;
    var CATALOG_TIMEOUT_MS = 6000;
    var YT_VIDEO_FILTER_PARAMS = 'EgIQAQ%3D%3D';
    var PROXY_FALLBACKS = [
        'https://api.allorigins.win/raw?url=',
        'https://cors.x2u.in?url='
    ];
    var WEB_SEARCH_PROXIES = [
        'https://api.codetabs.com/v1/proxy?quest=',
        'https://corsproxy.io/?url=',
        'https://api.allorigins.win/raw?url='
    ];
    var WEB_SEARCH_TIMEOUT_MS = 7000;
    var INVIDIOUS_REGISTRY_URL = 'https://api.invidious.io/instances.json?sort_by=api,health';
    var INVIDIOUS_SEED_INSTANCES = [
        'https://yt.chocolatemoo53.com'
    ];
    var INVIDIOUS_CACHE_KEY = 'yt_aic2_inv_instances_v1';
    var INVIDIOUS_CACHE_TTL = 6 * 60 * 60 * 1000;
    var INVIDIOUS_TIMEOUT_MS = 7000;

    var TIMEOUT_MS = 15000;
    var CASCADE_TIMEOUT_MS = 4500;
    var QUEUE_INTERVAL_MS = 500;
    var SCROLL_PAUSE_MS = 500;
    var MAX_PAGES_PER_SHELF = 3;
    var SHELF_BATCH_SIZE = 3;
    var CARDS_PER_PAGE = 20;

    var YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
    var UC_ID_RE = /^UC[A-Za-z0-9_-]{22}$/;
    var PL_ID_RE = /^(?:PL|UU|UULF)[A-Za-z0-9_-]{10,64}$/;
    var CTRL_CHAR_RE = /[\x00-\x1f\x7f-\x9f]+/g;
    var ALLOWED_HOSTS = [
        'youtube.com',
        'www.youtube.com',
        'm.youtube.com',
        'youtube-nocookie.com',
        'youtu.be',
        'i.ytimg.com',
        'yt3.ggpht.com',
        'yt3.googleusercontent.com',
        'googlevideo.com'
    ];

    var WL_STUDIOS = [
        { name: 'Runway', handle: '@runwayapp', query: 'Runway AI film' },
        { name: 'Pika', handle: '@pika_labs', query: 'Pika Labs AI film' },
        { name: 'Luma AI', handle: '@LumaLabsAI', query: 'Luma Dream Machine film' },
        { name: 'OpenAI Sora', handle: '@OpenAI', query: 'Sora OpenAI short film' },
        { name: 'Kling AI', handle: '@KlingAI', query: 'Kling AI film' },
        { name: 'Hailuo AI', handle: '@Hailuo_AI', query: 'Hailuo AI video' },
        { name: 'Midjourney', handle: '@midjourney', query: 'Midjourney video film' },
        { name: 'Stability AI', handle: '@StabilityAI', query: 'Stable Diffusion film' },
        { name: 'Curious Refuge', handle: '@CuriousRefuge', query: 'Curious Refuge AI film' },
        { name: 'Waymark', handle: '@waymark', query: 'Waymark AI video' },
        { name: 'Synthesia', handle: '@synthesiaIO', query: 'Synthesia AI video' },
        { name: 'HeyGen', handle: '@HeyGen', query: 'HeyGen AI video' },
        { name: 'PixVerse', handle: '@PixVerse_', query: 'PixVerse AI film' },
        { name: 'Vidu', handle: '@ViduAI', query: 'Vidu AI video' },
        { name: 'Genmo', handle: '@genmoai', query: 'Genmo Mochi video' },
        { name: 'Hedra', handle: '@hedra_labs', query: 'Hedra AI character video' },
        { name: 'ElevenLabs', handle: '@elevenlabs', query: 'ElevenLabs AI film' },
        { name: 'Civitai', handle: '@civitai', query: 'Civitai AI film' }
    ];

    var WL_FESTIVALS = [
        { name: 'AI Film Festival (Runway)', query: 'Runway AI Film Festival' },
        { name: 'AI International Film Festival', query: 'AI International Film Festival' },
        { name: 'Ars Electronica', query: 'Ars Electronica AI film' },
        { name: 'Sundance AI', query: 'Sundance AI short film' },
        { name: 'Annecy AI', query: 'Annecy AI animation film' },
        { name: 'SIGGRAPH AI', query: 'SIGGRAPH AI animation film' },
        { name: 'Project Odyssey (Civitai)', query: 'Project Odyssey AI film' },
        { name: 'Curious Refuge AI Film Fest', query: 'Curious Refuge AI Film Fest' },
        { name: 'Machine Cinema', query: 'Machine Cinema AI film' },
        { name: 'AI Film Awards', query: 'AI Film Awards short film' }
    ];

    var SHELVES = [
        {
            id: 'festivals',
            titleKey: 'yt_aic2_s_festivals',
            fallback: 'Фестивали и студии',
            queries: ['AI film festival', 'Runway AI Film Festival', 'AI short film festival', 'AI cinema awards']
        },
        {
            id: 'top_ai',
            titleKey: 'yt_aic2_s_top_ai',
            fallback: 'Топ ИИ-кино',
            queries: ['best AI film', 'top AI short film', 'award winning AI film', 'AI generated movie']
        },
        {
            id: 'new',
            titleKey: 'yt_aic2_s_new',
            fallback: 'Новинки',
            queries: ['new AI short film 2026', 'AI film 2025', 'latest AI movie', 'AI cinematic short 2026']
        },
        {
            id: 'shorts_films',
            titleKey: 'yt_aic2_s_shorts_films',
            fallback: 'Короткометражки (4.5+ мин)',
            minSec: 270,
            maxSec: 900,
            queries: ['AI short film', 'AI cinematic short', 'AI animated short', 'AI sci-fi short film']
        },
        {
            id: 'full_movies',
            titleKey: 'yt_aic2_s_full_movies',
            fallback: 'Полные фильмы (10+ мин)',
            minSec: 600,
            queries: ['AI full movie', 'AI feature film', 'AI generated full movie', 'AI movie 10 minutes']
        },
        {
            id: 'music_general',
            titleKey: 'yt_aic2_s_music_general',
            fallback: 'Музыка',
            isMusic: true,
            musicCategory: true,
            minSec: 150,
            excludeTechno: true,
            queries: ['synthwave ai music video cinematic', 'chillout ai generated music video', 'cinematic orchestral ai film music video', 'lofi ai animation music video']
        },
        {
            id: 'music_electronic',
            titleKey: 'yt_aic2_s_music_electronic',
            fallback: 'Электроника (Deep House / Trance / Techno / Progressive)',
            isMusic: true,
            musicCategory: true,
            minSec: 150,
            queries: ['deep house ai music video visualizer', 'progressive house melodic techno ai video', 'trance ai generated music video', 'techno ai visual art music video']
        },
        {
            id: 'music_female_vocal_trance',
            titleKey: 'yt_aic2_s_music_female_vocal_trance',
            fallback: 'Female Vocal Trance',
            isMusic: true,
            musicCategory: true,
            minSec: 150,
            queries: ['female vocal trance ai music video', 'vocal trance ai animated music video', 'uplifting trance female vocals ai visualizer', 'emotional vocal trance ai cinematic video']
        },
        {
            id: 'scifi',
            titleKey: 'yt_aic2_s_scifi',
            fallback: 'Sci-Fi',
            queries: ['AI sci-fi film', 'AI science fiction short', 'AI space film', 'AI cyberpunk film', 'AI dystopian film']
        },
        {
            id: 'steampunk',
            titleKey: 'yt_aic2_s_steampunk',
            fallback: 'Стимпанк',
            queries: ['AI steampunk film', 'steampunk AI video', 'steampunk AI short film', 'AI steampunk animation']
        },
        {
            id: 'cyberpunk',
            titleKey: 'yt_aic2_s_cyberpunk',
            fallback: 'Киберпанк',
            queries: ['cyberpunk ai film cinematic', 'cyberpunk ai animation neon city', 'cyberpunk ai short film dystopian', 'cyberpunk ai generated cinematic scene']
        },
        {
            id: 'fantasy',
            titleKey: 'yt_aic2_s_fantasy',
            fallback: 'Фэнтези',
            queries: ['fantasy ai film cinematic', 'fantasy ai animation epic', 'ai generated fantasy world cinematic', 'fantasy ai short film magic']
        },
        {
            id: 'animation',
            titleKey: 'yt_aic2_s_animation',
            fallback: 'Анимация',
            queries: ['3d ai animation short film', '2d ai animation cinematic', 'ai generated animation film', 'stylized ai animation cinematic scene']
        },
        {
            id: 'anime',
            titleKey: 'yt_aic2_s_anime',
            fallback: 'Аниме',
            queries: ['AI anime film', 'AI anime short', 'AI anime cinematic', 'AI fantasy animation']
        },
        {
            id: 'asmr_visual',
            titleKey: 'yt_aic2_s_asmr_visual',
            fallback: 'ASMR / Без слов',
            isMusic: true,
            minSec: 150,
            queries: ['asmr no talking ai visual', 'ai asmr visual relaxing music', 'asmr visual ai animation no voice', 'cinematic asmr ai ambience']
        },
        {
            id: 'horror',
            titleKey: 'yt_aic2_s_horror',
            fallback: 'Ужасы и мистика',
            queries: ['horror ai film cinematic', 'ai generated horror short film', 'horror ai animation dark atmosphere', 'creepy ai cinematic horror scene']
        },
        {
            id: 'thriller_noir',
            titleKey: 'yt_aic2_s_thriller_noir',
            fallback: 'Триллер / Нуар',
            queries: ['film noir ai cinematic', 'thriller ai short film cinematic', 'noir ai animation moody', 'ai generated thriller cinematic scene']
        },
        {
            id: 'drama',
            titleKey: 'yt_aic2_s_drama',
            fallback: 'Драма',
            queries: ['drama ai short film cinematic', 'emotional ai film cinematic', 'ai generated drama scene', 'cinematic ai drama storytelling']
        },
        {
            id: 'action',
            titleKey: 'yt_aic2_s_action',
            fallback: 'Экшен',
            queries: ['action ai film cinematic', 'ai generated action short film', 'action ai animation cinematic', 'ai cinematic action sequence']
        },
        {
            id: 'historical',
            titleKey: 'yt_aic2_s_historical',
            fallback: 'Исторические и эпос',
            queries: ['historical ai film cinematic', 'epic historical ai animation', 'ancient history ai cinematic', 'ai generated epic historical scene']
        },
        {
            id: 'space_doc',
            titleKey: 'yt_aic2_s_space_doc',
            fallback: 'Космос и документальное',
            queries: ['space ai documentary cinematic', 'cosmos ai film cinematic', 'ai generated space documentary', 'universe ai cinematic visual']
        },
        {
            id: 'comedy',
            titleKey: 'yt_aic2_s_comedy',
            fallback: 'Комедия',
            queries: ['comedy ai animation short', 'funny ai generated film', 'ai comedy cinematic scene', 'humorous ai animation']
        },
        {
            id: 'postapoc',
            titleKey: 'yt_aic2_s_postapoc',
            fallback: 'Постапокалипсис и катастрофы',
            queries: ['post apocalyptic ai film cinematic', 'ai generated disaster cinematic', 'post apocalypse ai animation', 'wasteland ai cinematic scene']
        },
        {
            id: 'romance',
            titleKey: 'yt_aic2_s_romance',
            fallback: 'Романтика и мелодрама',
            queries: ['romance ai film cinematic', 'ai generated romantic animation', 'romantic ai cinematic scene', 'love story ai animation']
        },
        {
            id: 'adventure_western',
            titleKey: 'yt_aic2_s_adventure_western',
            fallback: 'Приключения и вестерн',
            queries: ['adventure ai film cinematic', 'western ai cinematic', 'ai generated adventure animation', 'wild west ai short film']
        }
    ];

    var SHORTS_TEXT_RE = /#shorts\b|\byoutube\s+shorts\b|\bshorts\b/i;
    var VERTICAL_ASPECT_RE = /\b9\s*[:x\/]\s*16\b/i;
    var HIDDEN_FILTER_RE = /\bminimal\b|minimal[\s\-_]?(techno|house|deep|tech|dub)|microhouse|минимал/i;
    var EXCLUDED_TECHNO_RE = /\b(techno|hard\s*techno|acid\s*techno|melodic\s*techno)\b|техно/i;
    var SLOP_RE = /\btutorials?\b|how\s+to\s+(make|create|use|generate|build|animate|film|direct|start)|start\s+making\s+ai|beginner\s+friendly|how\s+i\s+made|step[\s\-]+by[\s\-]+step|(?:full|complete|beginner'?s?|ultimate)\s+(?:guide|course|walkthrough)|\bwalkthrough\b|\bmasterclass\b|\bcrash\s+course\b|\bbootcamp\b|\bworkshop\b|\blessons?\b|\bexplained\b|\bbreakdown\b|\bbehind\s+the\s+scenes\b|\bmaking\s+of\b|tips\s+(?:and|&)\s+tricks|prompt(?:s|ing)?\s+(?:guide|tips|tricks|tutorial|engineering)|best\s+ai\s+(?:video\s+)?(?:tools?|generators?|models?)|free\s+ai\s+(?:video\s+)?(?:tool|generator)|ai\s+video\s+generator|\breview\b|\bcomparison\b|\bbenchmark\b|\bworkflow\b|\bcomfyui\b|\bvs\.?\s+(?:runway|sora|kling|pika|luma|veo|hailuo|vidu|seedance|midjourney|gen[\s\-]?[234])\b|\b(cvpr|iccv|eccv|neurips|iclr|icml|aaai|arxiv|conference|symposium|colloquium|keynote|lectures?|seminars?|webinars?|podcasts?|interviews?|panel\s+discussion|\bpanel\b|\bwas\s+a\s+disaster\b|fireside\s+chat|q\s*&\s*a|livestream|live\s+stream|paper\s+(?:review|explained|summary|presentation)|research\s+(?:paper|talk|presentation)|technical\s+paper|two\s+minute\s+papers)\b|\bsiggraph\b.{0,30}\b(?:talk|paper|course|panel|technical|presentation|lecture)\b|\breaction\b|\bprank\b|\bcompilation\b|\btiktok\b|топ\s*10|(?:^|[\s.,!?;:\-\(\[])шок(?:$|[\s.,!?;:\-\)\]])|урок|обучени[еяю]|обучающ|туториал|гайд|инструкци[яи]|пошагов|мастер[\s\-]?класс|вебинар|(?:^|[\s.,!?;:\-\(\[])курс(?:$|[\s.,!?;:\-\)\]])|как\s+(?:сделать|создать|сгенерировать|делать|снять|пользоваться|работать)|(?:^|[\s.,!?;:\-\(\[])обзор(?:$|[\s.,!?;:\-\)\]])|(?:^|[\s.,!?;:\-\(\[])разбор(?:$|[\s.,!?;:\-\)\]])|сравнени[ея]|промпт[ыаов]?|за\s+кадром|бэкстейдж|конференци[яию]|лекци[яию]|(?:^|[\s.,!?;:\-\(\[])доклад(?:$|[\s.,!?;:\-\)\]])|симпозиум|семинар|подкаст|интервью|научн(?:ая|ый|ое|ые|ых)\s+(?:конференци|доклад|стать|работ|семинар)/i;
    var EDUCATIONAL_CHANNEL_RE = /\b(papers|tutorials?|academy|university|institute|conference|symposium|podcast|explained|reviews?)\b|урок|обучен|конференц|лекци/i;
    var AI_GENERATOR_RE = /\b(sora|runway(?:\s*ml)?|gen[\-\s]?[234]|kling(?:\s*ai)?|veo\s*[23]?|luma(?:\s*ai)?|dream\s*machine|pika(?:\s*labs)?|hailuo|minimax|vidu(?:\s*ai)?|pixverse|seedance|higgsfield|midjourney|stable\s*diffusion|wan\s*2(?:\.\d)?|suno(?:\s*ai)?|udio|elevenlabs|hedra|genmo|krea(?:\s*ai)?|kaiber|domoai|klingai|runwayapp)\b/i;
    var AI_CREATION_RE = /\b(ai[\-\s]+generated|generated\s+(?:by|with)\s+ai|made\s+(?:by|with|in|using)\s+ai|created\s+(?:by|with|using)\s+ai|ai[\-\s]+(?:short(?:\s+film)?|film|movie|cinema|animation|animated|music\s+video|visualizer|trailer|sci[\-\s]?fi|horror|fantasy|anime|cyberpunk|steampunk|documentary|asmr)|(?:short|sci[\-\s]?fi|horror|fantasy|cyberpunk|steampunk|animated)\s+ai\s+(?:film|movie|short|cinema|animation|video)|waiff|higgsfield\s+(?:global\s+)?(?:film\s+)?festival|runway\s+ai\s+film\s+festival)\b|сгенерирован[оаы]?\s+(?:ии|нейросет)|создан[оаы]?\s+(?:ии|нейросет)|ии[\-\s]*(?:фильм|кино|анимац|клип|мульт|короткометраж)|нейросет[ьия]\s+(?:фильм|кино|анимац|клип|видео)/i;
    var AI_CHANNEL_RE = /\b(ai\s+(?:film|films|cinema|movie|movies|studio|studios|art|animation|visuals?|music|short|shorts|creator|labs?)|generative\s+ai|neural\s+cinema)\b|нейросет|ии[\-\s]*(?:кино|фильм|студи|анимац)/i;
    var AI_TECH_SIG_RE = /(?:^|[\s\n])(?:negative\s+)?prompt\s*:|(?:^|[\s\n])seed\s*:\s*\d+|generated\s+with\s*:|tools?\s+used\s*:/i;
    var ABOUT_AI_RE = /\b(short\s+film\s+about\s+ai|film\s+about\s+ai|movie\s+about\s+ai|documentary\s+about\s+ai|about\s+artificial\s+intelligence|ai\s+that\s+runs\s+the\s+world|will\s+ai\s+replace|future\s+of\s+ai|ai\s+news|ai\s+update|truth\s+about\s+ai)\b|фильм\s+про\s+ии|фильм\s+об\s+ии|новости\s+ии|будущее\s+ии/i;
    var AI_RELEVANCE_RE = /\b(ai|a\.i\.|sora|runway|kling|pika|luma|midjourney|hailuo|vidu|pixverse|genmo|hedra|veo|gen[\-\s]?3|gen[\-\s]?4|neural|generative|ии|нейросет)/i;
    var FILM_CHANNEL_RE = /\b(film|films|cinema|studio|studios|pictures|animation|visual|visuals|ai|media|fest|festival|arts|production|productions|lab|labs|media)\b|кино|студи|фильм|анимац/i;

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

    var ICON_MENU = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" stroke-width="2"/><polygon points="10,9 16,12 10,15" fill="currentColor"/><circle cx="19" cy="5" r="2" fill="currentColor"/></svg>';
    var ICON_SEARCH = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';

    var STYLE = [
        '.items-line .card--yt-aic2 { width: 21em; }',
        '.card--yt-aic2 .card__view { padding-bottom: 56.25%; margin-bottom: 0.7em; }',
        '.card--yt-aic2 .card__img { object-fit: cover; }',
        '.card--yt-aic2 .card__title { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.3; max-height: 2.6em; }',
        '.card__ytAic2-desc { margin-top: 0.28em; font-size: 0.78em; line-height: 1.28; max-height: 2.56em; height: 2.56em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; opacity: 0.72; color: #fff; }',
        '.card__ytAic2-badge { position: absolute; left: 0.6em; bottom: 0.6em; padding: 0.2em 0.45em; border-radius: 0.4em; background: rgba(0, 0, 0, 0.8); font-size: 0.76em; font-weight: 700; line-height: 1.2; color: #fff; pointer-events: none; z-index: 2; }',
        '.card__ytAic2-badge--dur { left: auto; right: 0.6em; bottom: 0.6em; }',
        '.card__ytAic2-badge--wl { left: 0.6em; top: 0.6em; bottom: auto; background: rgba(16, 185, 129, 0.9); }',
        '.card__ytAic2-badge--hd { left: auto; right: 0.6em; top: 0.6em; bottom: auto; background: rgba(24, 144, 255, 0.9); }',
        '.card--yt-aic2-tile .card__view { background: rgba(255, 255, 255, 0.09); }',
        '.card--yt-aic2-tile .card__img { display: none !important; }',
        '.card--yt-aic2-tile .card__ytAic2-tile-lbl { position: absolute; top: 50%; left: 50%; -webkit-transform: translate(-50%, -50%); transform: translate(-50%, -50%); width: 84%; text-align: center; font-size: 1.2em; font-weight: 700; color: #fff; opacity: 0.92; line-height: 1.25; }',
        '.card--yt-aic2-tile .card__ytAic2-tile-sub { display: block; margin-top: 0.3em; font-size: 0.7em; font-weight: 500; opacity: 0.72; }',
        '.card--yt-aic2-search svg { position: absolute; top: 50%; left: 50%; -webkit-transform: translate(-50%, -50%); transform: translate(-50%, -50%); width: 3em; height: 3em; opacity: 0.85; }',
        '.yt-aic2-watch { padding: 0 1.5em 3em; }',
        '.yt-aic2-watch__inner { margin: 0 auto; max-width: 72em; }',
        '.yt-aic2-watch__bar { display: -webkit-flex; display: flex; -webkit-flex-wrap: wrap; flex-wrap: wrap; margin-bottom: 0.8em; }',
        '.yt-aic2-watch__btn { padding: 0.5em 1em; margin-right: 0.8em; margin-bottom: 0.5em; border-radius: 0.5em; background: rgba(255, 255, 255, 0.12); color: #fff; font-weight: 600; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; }',
        '.yt-aic2-watch__btn.focus, .yt-aic2-watch__btn:hover { background: #fff; color: #000; }',
        '.yt-aic2-watch__player { position: relative; padding-top: 56.25%; background: #000; border-radius: 0.8em; overflow: hidden; }',
        'body.selectbox--open .yt-aic2-watch__player { display: none !important; }',
        '.yt-aic2-watch__player iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }',
        '.yt-aic2-watch__title { margin-top: 0.8em; font-size: 1.5em; font-weight: 600; }',
        '.yt-aic2-watch__meta { margin-top: 0.4em; font-size: 1.05em; opacity: 0.82; }',
        '.yt-aic2-watch__hint { margin-top: 0.45em; font-size: 1em; opacity: 0.72; }',
        '.yt-aic2-yt-overlay { position: fixed; left: 0; top: 0; right: 0; bottom: 0; z-index: 9999; background: #000; overflow: hidden; }',
        '.yt-aic2-yt-frame { position: absolute; left: 0; top: -300px; -webkit-transform-origin: left top; transform-origin: left top; -webkit-transform: scale(0.5); transform: scale(0.5); pointer-events: none; }',
        '.yt-aic2-yt-frame iframe { width: 100%; height: 100%; border: 0; pointer-events: none; }',
        '.yt-aic2-yt-status { position: absolute; top: 50%; left: 50%; -webkit-transform: translate(-50%, -50%); transform: translate(-50%, -50%); padding: 0.7em 1.3em; border-radius: 0.6em; background: rgba(0, 0, 0, 0.78); color: #fff; font-size: 1.35em; font-weight: 600; z-index: 10002; pointer-events: none; text-align: center; }',
        '.yt-aic2-yt-status.is-hidden { display: none; }',
        '.yt-aic2-yt-hud { position: absolute; left: 0; right: 0; bottom: 0; padding: 1.8em 2.2em 1.4em; background: -webkit-linear-gradient(top, rgba(0,0,0,0), rgba(0,0,0,0.88)); background: linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.88)); color: #fff; z-index: 10001; pointer-events: none; -webkit-transition: opacity 0.2s ease; transition: opacity 0.2s ease; }',
        '.yt-aic2-yt-hud.is-hidden { opacity: 0; }',
        '.yt-aic2-yt-hud.is-hidden .yt-aic2-yt-hud__controls, .yt-aic2-yt-hud.is-hidden .yt-aic2-yt-hud__bar-hit { pointer-events: none; }',
        '.yt-aic2-yt-hud__title { font-size: 1.45em; font-weight: 600; margin-bottom: 0.35em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
        '.yt-aic2-yt-hud__meta { font-size: 1.05em; opacity: 0.88; margin-bottom: 0.25em; display: -webkit-flex; display: flex; -webkit-justify-content: space-between; justify-content: space-between; }',
        '.yt-aic2-yt-hud__bar-hit { pointer-events: auto; padding: 0.7em 0; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; }',
        '.yt-aic2-yt-hud__bar { position: relative; height: 0.42em; background: rgba(255, 255, 255, 0.24); border-radius: 0.21em; overflow: hidden; }',
        '.yt-aic2-yt-hud__buf { position: absolute; left: 0; top: 0; bottom: 0; width: 0%; background: rgba(255, 255, 255, 0.42); }',
        '.yt-aic2-yt-hud__pos { position: absolute; left: 0; top: 0; bottom: 0; width: 0%; background: #ff4d4f; }',
        '.yt-aic2-yt-hud__controls { pointer-events: auto; display: -webkit-flex; display: flex; -webkit-align-items: center; align-items: center; -webkit-justify-content: center; justify-content: center; -webkit-flex-wrap: wrap; flex-wrap: wrap; margin-top: 0.45em; }',
        '.yt-aic2-yt-ctrl-btn { min-height: 2.8em; padding: 0.45em 1em; margin: 0.15em 0.32em; border-radius: 0.55em; border: 1px solid rgba(255, 255, 255, 0.2); background: rgba(255, 255, 255, 0.14); color: #fff; font-size: 1.05em; font-weight: 600; line-height: 1.2; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-transition: background 0.15s ease, border-color 0.15s ease; transition: background 0.15s ease, border-color 0.15s ease; }',
        '.yt-aic2-yt-ctrl-btn:hover, .yt-aic2-yt-ctrl-btn:active { background: rgba(255, 255, 255, 0.3); }',
        '.yt-aic2-yt-ctrl-btn--play { min-width: 3.4em; background: rgba(255, 255, 255, 0.24); }',
        '.yt-aic2-yt-ctrl-btn--cc.is-active { background: rgba(255, 77, 79, 0.88); border-color: rgba(255, 255, 255, 0.45); color: #fff; }',
        '.yt-aic2-yt-ctrl-btn--cc.is-unavailable { opacity: 0.52; background: rgba(255, 255, 255, 0.06); border-color: rgba(255, 255, 255, 0.14); color: rgba(255, 255, 255, 0.72); }',
        '.yt-aic2-yt-ctrl-btn--stop { background: rgba(255, 77, 79, 0.28); border-color: rgba(255, 77, 79, 0.55); }',
        '.yt-aic2-yt-close { position: absolute; top: 1.1em; left: 1.3em; width: 2.8em; height: 2.8em; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.25); background: rgba(0, 0, 0, 0.62); color: #fff; font-size: 1.25em; font-weight: 700; line-height: 1; display: -webkit-flex; display: flex; -webkit-align-items: center; align-items: center; -webkit-justify-content: center; justify-content: center; z-index: 10003; pointer-events: auto; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-transition: opacity 0.2s ease, background 0.15s ease; transition: opacity 0.2s ease, background 0.15s ease; }',
        '.yt-aic2-yt-close:hover, .yt-aic2-yt-close:active { background: rgba(255, 77, 79, 0.8); }',
        '.yt-aic2-yt-close.is-hidden { opacity: 0; pointer-events: none; }',
        '.yt-aic2-yt-center-btn { position: absolute; top: 50%; left: 50%; -webkit-transform: translate(-50%, -50%); transform: translate(-50%, -50%); width: 4.4em; height: 4.4em; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.35); background: rgba(0, 0, 0, 0.6); color: #fff; font-size: 1.2em; font-weight: 700; line-height: 1; display: -webkit-flex; display: flex; -webkit-align-items: center; align-items: center; -webkit-justify-content: center; justify-content: center; z-index: 10003; pointer-events: auto; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-transition: opacity 0.2s ease, background 0.15s ease; transition: opacity 0.2s ease, background 0.15s ease; }',
        '.yt-aic2-yt-center-btn:hover, .yt-aic2-yt-center-btn:active { background: rgba(0, 0, 0, 0.82); }',
        '.yt-aic2-yt-center-btn.is-hidden { opacity: 0; pointer-events: none; }',
        '@media screen and (max-width: 768px), (orientation: portrait) { .yt-aic2-watch__player { padding-top: 0; height: 58vh; min-height: 26em; } .yt-aic2-yt-hud { padding: 1.4em 1.2em 1.1em; } .yt-aic2-yt-ctrl-btn { min-height: 2.7em; padding: 0.4em 0.78em; font-size: 0.96em; } }',
        '@media screen and (max-width: 480px) { .items-line .card--yt-aic2 { width: 18em; } }'
    ].join('\n');

    var LANG = {
        yt_aic2_title:                    { ru: 'AI Cinema YT 2', uk: 'AI Cinema YT 2', be: 'AI Cinema YT 2', en: 'AI Cinema YT 2' },
        yt_aic2_search:                   { ru: 'Поиск', uk: 'Пошук', be: 'Пошук', en: 'Search' },
        yt_aic2_search_hint:              { ru: 'Поиск ИИ-фильмов на YouTube', uk: 'Пошук ШІ-фільмів на YouTube', be: 'Пошук ШІ-фільмаў на YouTube', en: 'Search AI films on YouTube' },
        yt_aic2_search_empty:             { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', be: 'Нічога не знойдзена', en: 'Nothing found' },
        yt_aic2_tile_new:                 { ru: 'Новинки', uk: 'Новинки', be: 'Навінкі', en: 'New Releases' },
        yt_aic2_tile_creators:            { ru: 'Авторы / Студии', uk: 'Автори / Студії', be: 'Аўтары / Студыі', en: 'Creators / Studios' },
        yt_aic2_tile_festivals:           { ru: 'Фестивали', uk: 'Фестивалі', be: 'Фестывалі', en: 'Festivals' },
        yt_aic2_tile_genres:              { ru: 'Жанры', uk: 'Жанри', be: 'Жанры', en: 'Genres' },
        yt_aic2_tile_music:               { ru: 'Музыка', uk: 'Музика', be: 'Музыка', en: 'Music' },
        yt_aic2_recent:                   { ru: 'Недавно просмотренное', uk: 'Нещодавно переглянуте', be: 'Нядаўна прагледзенае', en: 'Recently Watched' },
        yt_aic2_back:                     { ru: 'Назад', uk: 'Назад', be: 'Назад', en: 'Back' },
        yt_aic2_audio_hint:               { ru: 'Для смены озвучки или субтитров откройте ⚙ внутри плеера', uk: 'Для зміни озвучки або субтитрів відкрийте ⚙ усередині плеєра', be: 'Для змены агучкі або субтытраў адкрыйце ⚙ унутры плэера', en: 'Open ⚙ inside the player to switch audio or subtitles' },
        yt_aic2_s_festivals:              { ru: 'Фестивали и студии', uk: 'Фестивалі та студії', be: 'Фестывалі і студыі', en: 'Festivals & Studios' },
        yt_aic2_s_top_ai:                 { ru: 'Топ ИИ-кино', uk: 'Топ ШІ-кіно', be: 'Топ ШІ-кіно', en: 'Top AI Cinema' },
        yt_aic2_s_new:                    { ru: 'Новинки', uk: 'Новинки', be: 'Навінкі', en: 'New Releases' },
        yt_aic2_s_shorts_films:           { ru: 'Короткометражки (4.5+ мин)', uk: 'Короткометражки (4.5+ хв)', be: 'Кароткаметражкі (4.5+ хв)', en: 'Short Films (4.5+ min)' },
        yt_aic2_s_full_movies:            { ru: 'Полные фильмы (10+ мин)', uk: 'Повні фільми (10+ хв)', be: 'Поўныя фільмы (10+ хв)', en: 'Full Movies (10+ min)' },
        yt_aic2_s_music_general:          { ru: 'Музыка', uk: 'Музика', be: 'Музыка', en: 'Music' },
        yt_aic2_s_music_electronic:       { ru: 'Электроника (Deep House / Trance / Techno / Progressive)', uk: 'Електроніка (Deep House / Trance / Techno / Progressive)', be: 'Электроніка (Deep House / Trance / Techno / Progressive)', en: 'Electronic (Deep House / Trance / Techno / Progressive)' },
        yt_aic2_s_music_female_vocal_trance: { ru: 'Female Vocal Trance', uk: 'Female Vocal Trance', be: 'Female Vocal Trance', en: 'Female Vocal Trance' },
        yt_aic2_s_scifi:                  { ru: 'Sci-Fi', uk: 'Sci-Fi', be: 'Sci-Fi', en: 'Sci-Fi' },
        yt_aic2_s_steampunk:              { ru: 'Стимпанк', uk: 'Стімпанк', be: 'Стымпанк', en: 'Steampunk' },
        yt_aic2_s_cyberpunk:              { ru: 'Киберпанк', uk: 'Кіберпанк', be: 'Кіберпанк', en: 'Cyberpunk' },
        yt_aic2_s_fantasy:                { ru: 'Фэнтези', uk: 'Фентезі', be: 'Фэнтэзі', en: 'Fantasy' },
        yt_aic2_s_animation:              { ru: 'Анимация', uk: 'Анімація', be: 'Анімацыя', en: 'Animation' },
        yt_aic2_s_anime:                  { ru: 'Аниме', uk: 'Аніме', be: 'Анімэ', en: 'Anime' },
        yt_aic2_s_asmr_visual:            { ru: 'ASMR / Без слов', uk: 'ASMR / Без слів', be: 'ASMR / Без слоў', en: 'ASMR / No Talking' },
        yt_aic2_s_horror:                 { ru: 'Ужасы и мистика', uk: 'Жахи та містика', be: 'Жахі і містыка', en: 'Horror & Mystery' },
        yt_aic2_s_thriller_noir:          { ru: 'Триллер / Нуар', uk: 'Трилер / Нуар', be: 'Трылер / Нуар', en: 'Thriller / Noir' },
        yt_aic2_s_drama:                  { ru: 'Драма', uk: 'Драма', be: 'Драма', en: 'Drama' },
        yt_aic2_s_action:                 { ru: 'Экшен', uk: 'Екшен', be: 'Экшэн', en: 'Action' },
        yt_aic2_s_historical:             { ru: 'Исторические и эпос', uk: 'Історичні та епос', be: 'Гістарычныя і эпас', en: 'Historical & Epic' },
        yt_aic2_s_space_doc:              { ru: 'Космос и документальное', uk: 'Космос та документальне', be: 'Космас і дакументальнае', en: 'Space & Documentary' },
        yt_aic2_s_comedy:                 { ru: 'Комедия', uk: 'Комедія', be: 'Камедыя', en: 'Comedy' },
        yt_aic2_s_postapoc:               { ru: 'Постапокалипсис и катастрофы', uk: 'Постапокаліпсис і катастрофи', be: 'Постапакаліпсіс і катастрофы', en: 'Post-Apocalyptic & Disaster' },
        yt_aic2_s_romance:                { ru: 'Романтика и мелодрама', uk: 'Романтика і мелодрама', be: 'Рамантыка і меладрама', en: 'Romance & Melodrama' },
        yt_aic2_s_adventure_western:      { ru: 'Приключения и вестерн', uk: 'Пригоди та вестерн', be: 'Прыгоды і вестэрн', en: 'Adventure & Western' },
        yt_aic2_set_filter_name:          { ru: 'Режим отбора', uk: 'Режим відбору', be: 'Рэжым адбору', en: 'Filter Mode' },
        yt_aic2_set_filter_descr:         { ru: 'Строгий: приоритет проверенным студиям и высокому качеству. Широкий: больше результатов', uk: 'Суворий: пріоритет перевіреним студіям і високій якості. Широкий: більше результатів', be: 'Строгі: прыярытэт правераным студыям і высокай якасці. Шырокі: больш вынікаў', en: 'Strict: prioritize trusted studios and high quality. Wide: show more results' },
        yt_aic2_set_filter_strict:        { ru: 'Строгий', uk: 'Суворий', be: 'Строгі', en: 'Strict' },
        yt_aic2_set_filter_wide:          { ru: 'Широкий', uk: 'Широкий', be: 'Шырокі', en: 'Wide' },
        yt_aic2_set_prebuf_name:          { ru: 'Предбуферизация старта', uk: 'Передбуферизація старту', be: 'Перадбуферызацыя старту', en: 'Start Pre-buffer' },
        yt_aic2_set_prebuf_descr:         { ru: 'Сколько секунд буфера накопить перед стартом воспроизведения во встроенном оверлее YouTube', uk: 'Скільки секунд буфера накопичити перед стартом відтворення у вбудованому оверлеї YouTube', be: 'Колькі секунд буфера назапасіць перад стартам прайгравання ва ўбудаваным оверлеі YouTube', en: 'Seconds to buffer ahead before playback starts in clean YouTube overlay' },
        yt_aic2_set_prebuf_0:             { ru: 'Выкл (0 сек)', uk: 'Вимк (0 сек)', be: 'Выкл (0 сек)', en: 'Off (0s)' },
        yt_aic2_set_prebuf_5:             { ru: '5 сек', uk: '5 сек', be: '5 сек', en: '5s' },
        yt_aic2_set_prebuf_8:             { ru: '8 сек', uk: '8 сек', be: '8 сек', en: '8s' },
        yt_aic2_set_sub_name:             { ru: 'Язык субтитров', uk: 'Мова субтитрів', be: 'Мова субтытраў', en: 'Subtitle Language' },
        yt_aic2_set_sub_descr:            { ru: 'Авто: язык интерфейса Lampa (для музыкальных клипов субтитры выключены по умолчанию)', uk: 'Авто: мова інтерфейсу Lampa (для музичних кліпів субтитри вимкнені за замовчуванням)', be: 'Аўта: мова інтэрфейсу Lampa (для музычных кліпаў субтытры выключаны па змаўчанні)', en: 'Auto: follows Lampa UI language (off by default on music videos)' },
        yt_aic2_set_sub_auto:             { ru: 'Авто (язык Lampa)', uk: 'Авто (мова Lampa)', be: 'Аўта (мова Lampa)', en: 'Auto (Lampa language)' },
        yt_aic2_set_sub_ru:               { ru: 'Русский (RU)', uk: 'Російська (RU)', be: 'Руская (RU)', en: 'Russian (RU)' },
        yt_aic2_set_sub_uk:               { ru: 'Украинский (UK)', uk: 'Українська (UK)', be: 'Украінская (UK)', en: 'Ukrainian (UK)' },
        yt_aic2_set_sub_be:               { ru: 'Белорусский (BE)', uk: 'Білоруська (BE)', be: 'Беларуская (BE)', en: 'Belarusian (BE)' },
        yt_aic2_set_sub_en:               { ru: 'Английский (EN)', uk: 'Англійська (EN)', be: 'Англійская (EN)', en: 'English (EN)' },
        yt_aic2_set_sub_off:              { ru: 'Выкл', uk: 'Вимк', be: 'Выкл', en: 'Off' },
        yt_aic2_set_ytdlp_name:           { ru: 'Сервер yt-dlp (для внешнего плеера)', uk: 'Сервер yt-dlp (для зовнішнього плеєра)', be: 'Сервер yt-dlp (для знешняга плэера)', en: 'yt-dlp Server (External Player)' },
        yt_aic2_set_ytdlp_descr:          { ru: 'Опционально: URL (например http://192.168.1.x:8765), используется только если в Настройки → Плеер выбран внешний плеер', uk: 'Опціонально: URL (наприклад http://192.168.1.x:8765), використовується лише якщо в Налаштування → Плеєр обрано зовнішній плеєр', be: 'Апцыянальна: URL (напрыклад http://192.168.1.x:8765), выкарыстоўваецца толькі калі ў Налады → Плэер абраны знешні плэер', en: 'Optional URL (e.g. http://192.168.1.x:8765), used only when an external player is selected in Settings → Player' },
        yt_aic2_set_proxy_name:           { ru: 'CORS-прокси (для Web)', uk: 'CORS-проксі (для Web)', be: 'CORS-проксі (для Web)', en: 'CORS Proxy (Desktop Web)' },
        yt_aic2_set_proxy_descr:          { ru: 'Используется только в браузере; на Android TV запросы идут напрямую', uk: 'Використовується лише в браузері; на Android TV запити йдуть напряму', be: 'Выкарыстоўваецца толькі ў браўзеры; на Android TV запыты ідуць напрамую', en: 'Used on Desktop Web only; Android TV connects directly' },
        yt_aic2_loading:                  { ru: 'Загрузка плеера...', uk: 'Завантаження плеєра...', be: 'Загрузка плэера...', en: 'Loading player...' },
        yt_aic2_buffering:                { ru: 'Буферизация...', uk: 'Буферизація...', be: 'Буферызацыя...', en: 'Buffering...' },
        yt_aic2_sec:                      { ru: 'сек', uk: 'сек', be: 'сек', en: 's' },
        yt_aic2_paused:                   { ru: 'Пауза', uk: 'Пауза', be: 'Паўза', en: 'Paused' },
        yt_aic2_cc_on:                    { ru: 'CC', uk: 'CC', be: 'CC', en: 'CC' },
        yt_aic2_cc_off:                   { ru: 'CC: выкл', uk: 'CC: вимк', be: 'CC: выкл', en: 'CC: off' },
        yt_aic2_cc_unavail:               { ru: 'CC: —', uk: 'CC: —', be: 'CC: —', en: 'CC: —' },
        yt_aic2_cc_neutral:               { ru: 'CC', uk: 'CC', be: 'CC', en: 'CC' },
        yt_aic2_stop:                     { ru: 'Стоп', uk: 'Стоп', be: 'Стоп', en: 'Stop' },
        yt_aic2_close:                    { ru: 'Закрыть', uk: 'Закрити', be: 'Закрыць', en: 'Close' },
        yt_aic2_rewind_15:                { ru: '⏪ -15с', uk: '⏪ -15с', be: '⏪ -15с', en: '⏪ -15s' },
        yt_aic2_forward_15:               { ru: '+15с ⏩', uk: '+15с ⏩', be: '+15с ⏩', en: '+15s ⏩' },
        yt_aic2_yt_fallback:              { ru: 'Оверлей YouTube недоступен — системный плеер', uk: 'Оверлей YouTube недоступний — системний плеєр', be: 'Оверлей YouTube недаступны — сістэмны плэер', en: 'YouTube overlay unavailable — falling back to native player' },
        yt_aic2_ytdlp_offline:            { ru: 'Сервер yt-dlp недоступен — пробуем резервный запуск', uk: 'Сервер yt-dlp недоступний — пробуємо резервний запуск', be: 'Сервер yt-dlp недаступны — спрабуем рэзервовы запуск', en: 'yt-dlp server unreachable — trying fallback' },
        yt_aic2_wl_badge:                 { ru: 'WL', uk: 'WL', be: 'WL', en: 'WL' }
    };

    var api_queue = [];
    var api_busy = false;
    var api_last_ts = 0;
    var api_backoff_until = 0;
    var api_backoff_ms = 2500;
    var mem_shelf_cache = {};
    var mem_meta_cache = {};
    var dyn_wl_mem = null;
    var dyn_bl_mem = null;
    var cdn_catalog_mem = null;
    var cdn_catalog_ts = 0;
    var cdn_catalog_inflight = false;
    var cdn_catalog_cbs = [];
    var cdn_trusted_channels = {};
    var opened_yt_ids = {};
    var card_modules = null;
    var play_lock_until = 0;
    var yt_api_state = 'idle';
    var yt_api_cbs = [];
    var yt_api_timer = null;
    var inv_instances_mem = null;
    var inv_instances_ts = 0;
    var inv_fetch_inflight = false;
    var inv_fetch_cbs = [];
    var yt_api_poll = null;
    var yt_overlay_seq = 0;
    var active_yt_overlay = null;

    function initLang() {
        try {
            if (window.Lampa && Lampa.Lang && Lampa.Lang.add) Lampa.Lang.add(LANG);
        } catch (e) {}
    }

    function tr(key, fallback) {
        try {
            if (window.Lampa && Lampa.Lang && Lampa.Lang.translate) {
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
        return fallback || key;
    }

    function trimStr(s) {
        return String(s == null ? '' : s).replace(/^\s+|\s+$/g, '');
    }

    function stripTags(s) {
        return trimStr(String(s == null ? '' : s)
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
            .replace(/\s+/g, ' '));
    }

    function isValidHttpUrl(url) {
        if (!url || typeof url !== 'string') return '';
        var s = trimStr(url).replace(/[\u0000-\u001F\u007F]/g, '');
        if (!s || s.length > 2048) return '';
        if (s.indexOf('//') === 0) s = 'https:' + s;
        if (!/^https?:\/\/[^\/\s]+/i.test(s)) return '';
        return s;
    }

    function safeHttpUrl(url) {
        return isValidHttpUrl(url);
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

    function isPrivateOrLocalHost(host) {
        if (!host || typeof host !== 'string') return true;
        var h = trimStr(host).toLowerCase();
        if (!h) return true;
        if (h.charAt(0) === '[' && h.charAt(h.length - 1) === ']') {
            h = h.substring(1, h.length - 1);
        }
        h = h.replace(/\.+$/, '');
        if (!h) return true;

        if (h === 'localhost') return true;
        if (h.length > 6 && h.substring(h.length - 6) === '.local') return true;
        if (h.length > 9 && h.substring(h.length - 9) === '.internal') return true;

        if (h.indexOf(':') !== -1) {
            if (h === '::1' || h === '0:0:0:0:0:0:0:1' || h === '::' || h === '0:0:0:0:0:0:0:0') return true;
            if (/^fe[89ab][0-9a-f]{0,1}:/i.test(h)) return true;
            if (/^f[cd][0-9a-f]{0,2}:/i.test(h)) return true;
            if (/^::ffff:/i.test(h)) {
                var mapped = h.substring(7);
                if (mapped.indexOf('.') !== -1) return isPrivateOrLocalHost(mapped);
                return true;
            }
            return false;
        }

        if (/^\d+$/.test(h)) return true;
        if (/^0x[0-9a-f]+$/i.test(h)) return true;

        var parts = h.split('.');
        var allNumeric = true;
        var i;
        for (i = 0; i < parts.length; i++) {
            if (!parts[i] || !/^(0x[0-9a-f]+|\d+)$/i.test(parts[i])) {
                allNumeric = false;
                break;
            }
        }
        if (allNumeric) {
            for (i = 0; i < parts.length; i++) {
                if (/^0x/i.test(parts[i])) return true;
                if (parts[i].length > 1 && parts[i].charAt(0) === '0') return true;
            }
            if (parts.length !== 4) return true;
            var a = parseInt(parts[0], 10);
            var b = parseInt(parts[1], 10);
            var c = parseInt(parts[2], 10);
            var d = parseInt(parts[3], 10);
            if (a < 0 || a > 255 || b < 0 || b > 255 || c < 0 || c > 255 || d < 0 || d > 255) return true;
            if (a === 0 || a === 10 || a === 127) return true;
            if (a === 169 && b === 254) return true;
            if (a === 172 && b >= 16 && b <= 31) return true;
            if (a === 192 && b === 168) return true;
        }

        return false;
    }

    function hostFromUrl(url) {
        var m = /^https?:\/\/([^\/?#]+)/i.exec(safeHttpUrl(url));
        if (!m) return '';
        var h = m[1].toLowerCase();
        var at = h.indexOf('@');
        if (at !== -1) h = h.substring(at + 1);
        if (h.charAt(0) === '[') {
            var closeBr = h.indexOf(']');
            if (closeBr !== -1) return h.substring(0, closeBr + 1);
        }
        var colon = h.indexOf(':');
        if (colon !== -1) h = h.substring(0, colon);
        return h;
    }

    function isAllowedHost(url) {
        var safe = safeHttpUrl(url);
        if (!safe) return false;
        var auth = /^https?:\/\/([^\/?#]+)/i.exec(safe);
        if (!auth || auth[1].indexOf('@') !== -1) return false;
        var host = hostFromUrl(safe);
        if (!host) return false;
        if (isPrivateOrLocalHost(host)) return false;
        for (var i = 0; i < ALLOWED_HOSTS.length; i++) {
            var d = ALLOWED_HOSTS[i];
            if (host === d) return true;
            if (host.length > d.length + 1 && host.substring(host.length - d.length - 1) === '.' + d) return true;
        }
        return false;
    }

    function sanitizeInvidiousOrigin(uri) {
        if (typeof uri !== 'string') return '';
        var s = trimStr(uri);
        var auth = /^https:\/\/([^\/?#]+)/i.exec(s);
        if (!auth || !auth[1] || auth[1].indexOf('@') !== -1) return '';
        var host = hostFromUrl(s);
        if (!host || host.indexOf('.') === -1 || isPrivateOrLocalHost(host)) return '';
        return 'https://' + auth[1].toLowerCase();
    }

    function isTvOrAndroid() {
        try {
            if (window.Lampa && Lampa.Platform) {
                if (Lampa.Platform.is && (Lampa.Platform.is('android') || Lampa.Platform.is('webos') || Lampa.Platform.is('tizen'))) return true;
                if (typeof Lampa.Platform.tv === 'function' && Lampa.Platform.tv()) return true;
            }
        } catch (e) {}
        return /Android|TV|SmartTV|Web0S|webOS|Tizen|NetCast/i.test(navigator.userAgent || '');
    }

    function isAndroidPlatform() {
        try {
            if (window.Lampa && Lampa.Platform && typeof Lampa.Platform.is === 'function') {
                if (Lampa.Platform.is('android')) return true;
            }
        } catch (e) {}
        return /Android/i.test(navigator.userAgent || '');
    }

    function storageGet(key, def) {
        try {
            if (window.Lampa && Lampa.Storage && typeof Lampa.Storage.get === 'function') {
                var v = Lampa.Storage.get(key, def);
                return (v === undefined || v === null) ? def : v;
            }
        } catch (e) {}
        return def;
    }

    function storageSet(key, val) {
        try {
            if (window.Lampa && Lampa.Storage && typeof Lampa.Storage.set === 'function') {
                Lampa.Storage.set(key, val);
            }
        } catch (e) {}
    }

    function getLampaLang() {
        var raw = String(storageGet('language', 'ru') || 'ru').toLowerCase().substring(0, 2);
        if (raw === 'ua') raw = 'uk';
        if (raw === 'ru' || raw === 'uk' || raw === 'be' || raw === 'en') return raw;
        return 'en';
    }

    function getTargetAudioLangs(lang) {
        var code = String(lang || getLampaLang()).toLowerCase().substring(0, 2);
        if (code === 'ua') code = 'uk';
        if (code === 'ru') return ['ru', 'ru-RU', 'uk', 'be', 'en'];
        if (code === 'uk') return ['uk', 'uk-UA', 'ru', 'be', 'en'];
        if (code === 'be') return ['be', 'be-BY', 'ru', 'uk', 'en'];
        return ['en', 'en-US'];
    }

    function getSettingFilterMode() {
        var v = String(storageGet('yt_aicinema2_filter_mode', 'strict') || 'strict').toLowerCase();
        return (v === 'wide') ? 'wide' : 'strict';
    }

    function getSettingPrebuf() {
        var raw = storageGet('yt_aicinema2_prebuf', '5');
        var n = parseInt(String(raw == null ? '5' : raw), 10);
        if (n === 0 || n === 5 || n === 8) return n;
        return 5;
    }

    function getSettingSubtitleLang() {
        var v = String(storageGet('yt_aicinema2_subtitle_lang', 'auto') || 'auto').toLowerCase();
        if (v === 'ru' || v === 'uk' || v === 'be' || v === 'en' || v === 'off' || v === 'auto') return v;
        return 'auto';
    }

    function getYtDlpServer() {
        var raw = String(storageGet('yt_aicinema2_ytdlp_server', '') || '');
        var valid = isValidHttpUrl(raw);
        return valid ? valid.replace(/\/+$/, '') : '';
    }

    function getProxyBase() {
        var raw = String(storageGet('yt_aicinema2_proxy', '') || '');
        return isValidHttpUrl(raw);
    }

    function resolveSubtitleConfig(video, uiLang) {
        var lang = uiLang || getLampaLang();
        var subPref = getSettingSubtitleLang();
        if (subPref === 'off') {
            return { enable: false, lang: '', ccLangPref: '', ccLoadPolicy: 0 };
        }
        if (subPref === 'auto' && video && video.isMusic) {
            return { enable: false, lang: lang, ccLangPref: lang, ccLoadPolicy: 0 };
        }
        var ccLang = (subPref === 'auto' || !subPref) ? lang : subPref;
        return { enable: true, lang: ccLang, ccLangPref: ccLang, ccLoadPolicy: 1 };
    }

    function getGlobalPlayerSetting() {
        var val = '';
        try {
            if (window.Lampa && Lampa.Storage) {
                if (typeof Lampa.Storage.field === 'function') val = Lampa.Storage.field('player');
                if ((val == null || val === '') && typeof Lampa.Storage.get === 'function') val = Lampa.Storage.get('player', 'inner');
            }
        } catch (e) {}
        var norm = trimStr(val).toLowerCase();
        return norm || 'inner';
    }

    function isInnerPlayerSetting(p) {
        var v = trimStr(p).toLowerCase();
        return v === '' || v === 'inner' || v === 'lampa' || v === 'ios';
    }

    function parseDurationText(txt) {
        var s = trimStr(txt);
        if (!s) return 0;
        var m = /(\d{1,3}):([0-5]?\d):([0-5]?\d)/.exec(s);
        if (m) return parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseInt(m[3], 10);
        m = /(\d{1,3}):([0-5]?\d)/.exec(s);
        if (m) return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
        return 0;
    }

    function parseViewCount(txt) {
        var s = trimStr(txt).toLowerCase().replace(/\u00a0|\u202f/g, ' ');
        if (!s) return 0;
        if (s.indexOf('no views') !== -1 || s.indexOf('нет просмотров') !== -1) return 0;

        var mult = 1;
        if (/\b(b|bn|billion|млрд)\b/i.test(s) || /млрд/.test(s)) mult = 1000000000;
        else if (/\b(m|mn|million|млн)\b/i.test(s) || /млн/.test(s)) mult = 1000000;
        else if (/\b(k|thousand|тыс|тис)\b/i.test(s) || /тыс|тис/.test(s)) mult = 1000;

        if (mult > 1) {
            var nm = /(\d+(?:[.,]\d+)?)/.exec(s);
            if (!nm) return 0;
            var val = parseFloat(nm[1].replace(',', '.'));
            return isNaN(val) ? 0 : Math.round(val * mult);
        }

        var compact = s.replace(/\s+/g, '');
        var suffixM = /(\d+(?:[.,]\d+)?)([kmb])(?:\b|views|просмотр)/i.exec(compact);
        if (suffixM) {
            var base = parseFloat(suffixM[1].replace(',', '.'));
            var suf = suffixM[2].toLowerCase();
            var sm = suf === 'b' ? 1000000000 : (suf === 'm' ? 1000000 : 1000);
            return isNaN(base) ? 0 : Math.round(base * sm);
        }

        var rawM = /(\d[\d\s.,]*)/.exec(s);
        if (!rawM) return 0;
        var digits = rawM[1].replace(/[\s.,]/g, '');
        var n = parseInt(digits, 10);
        return isNaN(n) ? 0 : n;
    }

    function parsePublishedAgeDays(txt) {
        var s = trimStr(txt).toLowerCase();
        if (!s) return 9999;
        var m = /(\d+)/.exec(s);
        var n = m ? parseInt(m[1], 10) : 1;
        if (isNaN(n) || n <= 0) n = 1;
        if (/second|minute|hour|секунд|минут|хвилин|час|годин|гадзін/.test(s)) return 0;
        if (/day|дн|день|дня|дней|діб/.test(s)) return n;
        if (/week|недел|тижд|тыдн/.test(s)) return n * 7;
        if (/month|месяц|місяц|мес/.test(s)) return n * 30;
        if (/year|год|лет|рік|рок|гадо/.test(s)) return n * 365;
        return 9999;
    }

    function normalizeTitle(t) {
        return trimStr(String(t == null ? '' : t)
            .toLowerCase()
            .replace(/[\[\(\{][^\]\)\}]{0,40}[\]\)\}]/g, ' ')
            .replace(/[^a-z0-9\u0400-\u04ff\s]/g, ' ')
            .replace(/\s+/g, ' '));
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

    function getTextFromRuns(node) {
        if (!node) return '';
        if (typeof node === 'string') return stripTags(node);
        if (node.simpleText) return stripTags(node.simpleText);
        if (node.runs && node.runs.length) {
            var parts = [];
            for (var i = 0; i < node.runs.length; i++) {
                if (node.runs[i] && node.runs[i].text) parts.push(node.runs[i].text);
            }
            return stripTags(parts.join(''));
        }
        return '';
    }

    function isShortItem(raw, parsed) {
        var r = raw || {};
        var p = parsed || {};

        if (r.reelItemRenderer || r.shortsLockupViewModel) return true;
        var vr = r.videoRenderer || r;
        if (vr.reelItemRenderer || vr.shortsLockupViewModel) return true;
        if (vr.navigationEndpoint && vr.navigationEndpoint.reelWatchEndpoint) return true;
        if (r.navigationEndpoint && r.navigationEndpoint.reelWatchEndpoint) return true;

        var overlays = vr.thumbnailOverlays || r.thumbnailOverlays || [];
        for (var i = 0; i < overlays.length; i++) {
            var ts = overlays[i] && overlays[i].thumbnailOverlayTimeStatusRenderer;
            if (ts) {
                if (String(ts.style || '').toUpperCase() === 'SHORTS') return true;
                if (ts.icon && String(ts.icon.iconType || '').toUpperCase() === 'SHORTS') return true;
            }
        }

        var url = String(p.url || '');
        if (!url && vr.navigationEndpoint && vr.navigationEndpoint.commandMetadata &&
            vr.navigationEndpoint.commandMetadata.webCommandMetadata) {
            url = String(vr.navigationEndpoint.commandMetadata.webCommandMetadata.url || '');
        }
        if (url.toLowerCase().indexOf('/shorts/') !== -1) return true;

        var len = parseInt(p.lengthSeconds, 10) || 0;
        if (len > 0 && len < 90) return true;

        var text = String(p.title || '') + ' ' + String(p.desc || '');
        if (SHORTS_TEXT_RE.test(text)) return true;
        if (VERTICAL_ASPECT_RE.test(text)) return true;

        var thumbs = p.thumbnails || (vr.thumbnail && vr.thumbnail.thumbnails) || [];
        for (var t = 0; t < thumbs.length; t++) {
            var th = thumbs[t];
            if (th && th.width > 0 && th.height > 0 && th.height > th.width) return true;
        }
        if (p.width > 0 && p.height > 0 && p.height > p.width) return true;

        return false;
    }

    function isHiddenMinimalBlocked(item) {
        if (!item) return false;
        var blob = String(item.title || '') + ' ' + String(item.channel || '') + ' ' + String(item.desc || '');
        return HIDDEN_FILTER_RE.test(blob);
    }

    function isExcludedTechno(item) {
        if (!item) return false;
        var blob = String(item.title || '') + ' ' + String(item.channel || '') + ' ' + String(item.desc || '');
        return EXCLUDED_TECHNO_RE.test(blob);
    }

    function uppercaseRatio(text) {
        var s = String(text || '').replace(/\b(AI|ASMR|4K|8K|HD|UHD|CGI|POV|OST|HQ)\b/g, '');
        var letters = 0;
        var upper = 0;
        for (var i = 0; i < s.length; i++) {
            var ch = s.charAt(i);
            if (/[A-Za-z\u0400-\u04FF]/.test(ch)) {
                letters++;
                if (ch === ch.toUpperCase() && ch !== ch.toLowerCase()) upper++;
            }
        }
        if (letters < 12) return 0;
        return upper / letters;
    }

    function isSlopOrTutorial(item) {
        if (!item) return false;
        var title = String(item.title || '');
        var blob = title + ' ' + String(item.desc || '');
        if (SLOP_RE.test(blob)) return true;
        if (EDUCATIONAL_CHANNEL_RE.test(String(item.channel || ''))) return true;
        if (ABOUT_AI_RE.test(blob) && !AI_GENERATOR_RE.test(blob + ' ' + String(item.channel || ''))) return true;
        if (uppercaseRatio(title) > 0.45) return true;
        return false;
    }

    function isTrustedCdnChannel(item) {
        if (!item || !item.channelId) return false;
        var cid = String(item.channelId);
        return isSafeKey(cid) && !!cdn_trusted_channels[cid];
    }

    function cleanDescText(raw, maxLen) {
        var lim = maxLen || 140;
        var s = stripTags(String(raw == null ? '' : raw)).replace(CTRL_CHAR_RE, ' ').replace(/\s+/g, ' ');
        s = trimStr(s);
        if (s.length > lim) s = trimStr(s.substring(0, lim - 1)) + '…';
        return s;
    }

    function hasStrongAiProvenance(item) {
        if (!item) return false;
        var titleDesc = String(item.title || '') + ' ' + String(item.desc || '');
        var ch = String(item.channel || '') + ' ' + String(item.channelHandle || '');
        var allBlob = titleDesc + ' ' + ch;
        if (AI_GENERATOR_RE.test(allBlob)) return true;
        if (AI_CREATION_RE.test(titleDesc)) return true;
        if (AI_TECH_SIG_RE.test(titleDesc)) return true;
        if (AI_CHANNEL_RE.test(ch)) return true;
        if (isTrustedCdnChannel(item)) return true;
        if (isCuratedWhitelistChannel(item)) return true;
        return false;
    }

    function getDynamicWhitelist() {
        if (dyn_wl_mem) return dyn_wl_mem;
        var raw = storageGet(DYN_WL_KEY, null);
        if (typeof raw === 'string') raw = safeJsonParse(raw, null);
        if (raw && typeof raw === 'object') dyn_wl_mem = raw;
        else dyn_wl_mem = {};
        return dyn_wl_mem;
    }

    function saveDynamicWhitelist() {
        var map = getDynamicWhitelist();
        var keys = [];
        for (var k in map) {
            if (isSafeKey(k) && Object.prototype.hasOwnProperty.call(map, k)) keys.push(k);
        }
        if (keys.length > DYN_WL_LIMIT) {
            keys.sort(function (a, b) {
                return (map[b].ts || 0) - (map[a].ts || 0);
            });
            var trimmed = {};
            for (var i = 0; i < DYN_WL_LIMIT; i++) {
                if (isSafeKey(keys[i])) trimmed[keys[i]] = map[keys[i]];
            }
            dyn_wl_mem = trimmed;
            map = trimmed;
        }
        storageSet(DYN_WL_KEY, map);
    }

    function channelKeyOf(item) {
        var ch = trimStr(String((item && (item.channelId || item.channelHandle || item.channel)) || '')).toLowerCase();
        return ch;
    }

    function recordDynamicWhitelistHit(item, score) {
        if (!item || score < 70) return;
        var key = channelKeyOf(item);
        if (!isSafeKey(key)) return;
        var map = getDynamicWhitelist();
        var entry = map[key] || { hits: 0, ids: {}, ts: 0, name: item.channel || '' };
        if (!entry.ids || typeof entry.ids !== 'object') entry.ids = {};
        var id = String(item.ytId || item.id || '');
        if (isSafeKey(id) && !entry.ids[id]) {
            entry.ids[id] = 1;
            entry.hits = (entry.hits || 0) + 1;
        }
        entry.ts = Date.now();
        entry.name = item.channel || entry.name || '';
        map[key] = entry;
        saveDynamicWhitelist();
    }

    function isStaticWhitelistChannel(item) {
        if (!item) return false;
        var ch = String(item.channel || '').toLowerCase();
        var handle = String(item.channelHandle || '').toLowerCase();
        var i;
        for (i = 0; i < WL_STUDIOS.length; i++) {
            var st = WL_STUDIOS[i];
            var sn = st.name.toLowerCase();
            var sh = st.handle.toLowerCase();
            if (ch && ch.indexOf(sn) !== -1) return true;
            if (handle && handle.indexOf(sh) !== -1) return true;
            if (ch && sh.length > 2 && ch.indexOf(sh.substring(1)) !== -1) return true;
        }
        return false;
    }

    function getDynamicBlacklist() {
        if (dyn_bl_mem) return dyn_bl_mem;
        var raw = storageGet(DYN_BL_KEY, null);
        if (typeof raw === 'string') raw = safeJsonParse(raw, null);
        if (raw && typeof raw === 'object') dyn_bl_mem = raw;
        else dyn_bl_mem = {};
        return dyn_bl_mem;
    }

    function saveDynamicBlacklist() {
        var map = getDynamicBlacklist();
        var keys = [];
        for (var k in map) {
            if (isSafeKey(k) && Object.prototype.hasOwnProperty.call(map, k)) keys.push(k);
        }
        if (keys.length > DYN_BL_LIMIT) {
            keys.sort(function (a, b) {
                return (map[b].ts || 0) - (map[a].ts || 0);
            });
            var trimmed = {};
            for (var i = 0; i < DYN_BL_LIMIT; i++) {
                if (isSafeKey(keys[i])) trimmed[keys[i]] = map[keys[i]];
            }
            dyn_bl_mem = trimmed;
            map = trimmed;
        }
        storageSet(DYN_BL_KEY, map);
    }

    function recordDynamicBlacklistHit(item) {
        if (!item || isStaticWhitelistChannel(item)) return;
        var key = channelKeyOf(item);
        if (!isSafeKey(key)) return;
        var map = getDynamicBlacklist();
        var entry = map[key] || { hits: 0, ids: {}, ts: 0, name: item.channel || '' };
        if (!entry.ids || typeof entry.ids !== 'object') entry.ids = {};
        var id = String(item.ytId || item.id || '');
        if (isSafeKey(id) && !entry.ids[id]) {
            entry.ids[id] = 1;
            entry.hits = (entry.hits || 0) + 1;
        }
        entry.ts = Date.now();
        entry.name = item.channel || entry.name || '';
        map[key] = entry;
        saveDynamicBlacklist();
    }

    function isDynamicBlacklistedChannel(item) {
        if (!item || isStaticWhitelistChannel(item)) return false;
        var key = channelKeyOf(item);
        if (!isSafeKey(key)) return false;
        var map = getDynamicBlacklist();
        return !!(map[key] && (map[key].hits || 0) >= 2);
    }

    function isCuratedWhitelistChannel(item) {
        if (!item) return false;
        var ch = String(item.channel || '').toLowerCase();
        var handle = String(item.channelHandle || '').toLowerCase();
        var title = String(item.title || '').toLowerCase();
        var i;

        for (i = 0; i < WL_STUDIOS.length; i++) {
            var st = WL_STUDIOS[i];
            var sn = st.name.toLowerCase();
            var sh = st.handle.toLowerCase();
            if (ch && ch.indexOf(sn) !== -1) return true;
            if (handle && handle.indexOf(sh) !== -1) return true;
            if (ch && sh.length > 2 && ch.indexOf(sh.substring(1)) !== -1) return true;
        }
        for (i = 0; i < WL_FESTIVALS.length; i++) {
            var fn = WL_FESTIVALS[i].name.toLowerCase().replace(/\s*\([^)]*\)\s*/g, '');
            if (fn.length >= 6 && (ch.indexOf(fn) !== -1 || title.indexOf(fn) !== -1)) return true;
        }

        var dkey = channelKeyOf(item);
        if (isSafeKey(dkey)) {
            var dyn = getDynamicWhitelist();
            if (dyn[dkey] && (dyn[dkey].hits || 0) >= 3) return true;
        }
        return false;
    }

    function scoreCandidate(item, shelfDef) {
        if (!item) return 0;
        var sDef = shelfDef || {};
        var len = parseInt(item.lengthSeconds, 10) || 0;
        var score = 0;

        var minSec = parseInt(sDef.minSec, 10) || 0;
        if (minSec > 0 && len > 0 && len < minSec) {
            return 0;
        }
        if (sDef.id === 'full_movies' && len > 0 && len < 600) {
            return 0;
        }

        var durScore = 10;
        if (sDef.id === 'full_movies') {
            if (len >= 600) durScore = 20;
            else if (len === 0) durScore = 8;
            else durScore = 0;
        } else if (sDef.id === 'shorts_films') {
            if (len >= 270 && len <= 900) durScore = 20;
            else if (len > 900 && len <= 1800) durScore = 12;
            else if (len > 1800) durScore = 4;
            else if (len === 0) durScore = 8;
            else durScore = 0;
        } else if (sDef.isMusic) {
            if (len >= 150 && len <= 1800) durScore = 20;
            else if (len > 1800 && len <= 3600) durScore = 12;
            else if (len > 3600) durScore = 4;
            else if (len === 0) durScore = 8;
            else durScore = 0;
        } else {
            if (len >= 120 && len <= 1800) durScore = 20;
            else if ((len >= 90 && len < 120) || (len > 1800 && len <= 3600)) durScore = 12;
            else if (len > 3600) durScore = 4;
            else durScore = 10;
        }
        score += durScore;

        var chTrust = 0;
        var wlMatch = isCuratedWhitelistChannel(item);
        if (wlMatch) chTrust = 25;
        else if (item.verified || FILM_CHANNEL_RE.test(String(item.channel || ''))) chTrust = 10;
        score += chTrust;

        var relScore = 0;
        var titleLower = String(item.title || '').toLowerCase();
        var descLower = String(item.desc || '').toLowerCase();
        var combined = titleLower + ' ' + descLower;
        if (AI_RELEVANCE_RE.test(combined)) relScore += 10;

        var queries = sDef.queries || [];
        var kwMatched = false;
        if (queries.length) {
            var stopWords = { ai: 1, the: 1, and: 1, for: 1, with: 1, video: 1, clip: 1, film: 1, movie: 1 };
            for (var q = 0; q < queries.length && !kwMatched; q++) {
                var words = String(queries[q]).toLowerCase().split(/\s+/);
                for (var w = 0; w < words.length; w++) {
                    var word = words[w];
                    if (word.length < 3 || (isSafeKey(word) && Object.prototype.hasOwnProperty.call(stopWords, word))) continue;
                    if (titleLower.indexOf(word) !== -1) {
                        kwMatched = true;
                        break;
                    }
                }
            }
            if (kwMatched) relScore += 10;
            else if (/\b(short|movie|cinema|animation|visual|music|film)\b/i.test(titleLower)) relScore += 6;
        } else {
            if (/\b(short|movie|cinema|animation|visual|film)\b/i.test(titleLower)) relScore += 10;
        }
        if (relScore > 20) relScore = 20;
        score += relScore;

        var views = parseInt(item.viewCount, 10) || 0;
        var viewScore = 0;
        if (views >= 5000) viewScore = 15;
        else if (views >= 1000) viewScore = 10;
        else if (views >= 200) viewScore = 5;
        else if (views === 0) viewScore = 6;
        else viewScore = 0;
        score += viewScore;

        var hdText = String(item.title || '') + ' ' + String(item.badgeText || '');
        var isHd = !!(item.isHd || /\b(4k|uhd|hd|1080p|2160p)\b/i.test(hdText));
        score += isHd ? 10 : 4;

        var recLang = 0;
        var ageDays = typeof item.ageDays === 'number' ? item.ageDays : parsePublishedAgeDays(item.publishedText);
        if (ageDays <= 90) recLang += 5;

        var uiLang = getLampaLang();
        var langMatch = false;
        if (item.hasCaptions) langMatch = true;
        else if (uiLang === 'en' && /[a-z]{3}/i.test(item.title || '')) langMatch = true;
        else if ((uiLang === 'ru' || uiLang === 'uk' || uiLang === 'be') && /[\u0400-\u04FF]{3}/.test(item.title || '')) langMatch = true;
        if (langMatch) recLang += 5;
        score += recLang;

        if (score > 100) score = 100;
        if (score < 0) score = 0;
        return score;
    }

    function dedupeCards(cards) {
        if (!cards || !cards.length) return [];
        var byId = {};
        var byTitle = {};
        var out = [];

        for (var i = 0; i < cards.length; i++) {
            var c = cards[i];
            if (!c) continue;
            var id = String(c.ytId || c.id || '');
            var nt = normalizeTitle(c.title || c.name || '');
            var sc = parseInt(c.score, 10) || 0;

            var existingIdx = -1;
            if (isSafeKey(id) && typeof byId[id] === 'number') existingIdx = byId[id];
            else if (isSafeKey(nt) && typeof byTitle[nt] === 'number') existingIdx = byTitle[nt];

            if (existingIdx !== -1) {
                var prev = out[existingIdx];
                if (sc > (parseInt(prev.score, 10) || 0)) {
                    out[existingIdx] = c;
                    if (isSafeKey(id)) byId[id] = existingIdx;
                    if (isSafeKey(nt)) byTitle[nt] = existingIdx;
                }
            } else {
                var idx = out.length;
                out.push(c);
                if (isSafeKey(id)) byId[id] = idx;
                if (isSafeKey(nt)) byTitle[nt] = idx;
            }
        }
        return out;
    }

    function filterAndScoreShelf(items, shelfDef, opts) {
        var sDef = shelfDef || {};
        var o = opts || {};
        var mode = o.mode || getSettingFilterMode();
        var threshold = mode === 'wide' ? 45 : 60;
        var isMusicShelf = !!(sDef.isMusic || o.isMusic);
        var excludeTechno = !!(sDef.excludeTechno || o.excludeTechno);
        var minSec = parseInt(sDef.minSec, 10) || 0;
        var passed = [];

        for (var i = 0; i < (items || []).length; i++) {
            var item = items[i];
            if (!item) continue;
            if (isShortItem(item._raw || item, item)) continue;
            if (minSec > 0 && item.lengthSeconds > 0 && item.lengthSeconds < minSec) continue;
            if (sDef.id === 'full_movies' && item.lengthSeconds > 0 && item.lengthSeconds < 600) continue;
            if (isMusicShelf && isHiddenMinimalBlocked(item)) continue;
            if (excludeTechno && isExcludedTechno(item)) continue;
            if (isDynamicBlacklistedChannel(item)) continue;
            if (isSlopOrTutorial(item)) {
                recordDynamicBlacklistHit(item);
                continue;
            }
            if (!o.trustedSource) {
                if (mode !== 'wide') {
                    if (!hasStrongAiProvenance(item)) continue;
                } else {
                    var tdBlob = String(item.title || '') + ' ' + String(item.desc || '');
                    if (!hasStrongAiProvenance(item) && !AI_RELEVANCE_RE.test(tdBlob)) continue;
                }
            }

            var sc = scoreCandidate(item, sDef);
            if (o.trustedSource && sc < threshold) sc = threshold;
            if (sc < threshold) continue;

            var card = {};
            for (var k in item) {
                if (isSafeKey(k) && Object.prototype.hasOwnProperty.call(item, k) && k !== '_raw') card[k] = item[k];
            }
            card.score = sc;
            card.isMusic = isMusicShelf || !!item.isMusic;
            card.isWl = isCuratedWhitelistChannel(item);
            card.source = HISTORY_SOURCE;
            card._yt_aicinema2 = true;
            if (sc >= 70) recordDynamicWhitelistHit(card, sc);
            passed.push(card);
        }

        passed = dedupeCards(passed);
        passed.sort(function (a, b) {
            return (b.score || 0) - (a.score || 0) || (b.viewCount || 0) - (a.viewCount || 0);
        });
        return passed;
    }

    function loadShelfCacheMap() {
        var raw = storageGet(SHELF_CACHE_KEY, null);
        if (typeof raw === 'string') raw = safeJsonParse(raw, null);
        return (raw && typeof raw === 'object') ? raw : {};
    }

    function getCachedShelf(cacheKey) {
        if (!isSafeKey(cacheKey)) return null;
        var now = Date.now();
        var entry = mem_shelf_cache[cacheKey];
        if (entry && entry.ts && (now - entry.ts) < SHELF_CACHE_TTL) return entry.cards;
        var map = loadShelfCacheMap();
        entry = map[cacheKey];
        if (entry && entry.ts && (now - entry.ts) < SHELF_CACHE_TTL && Array.isArray(entry.cards)) {
            mem_shelf_cache[cacheKey] = entry;
            return entry.cards;
        }
        return null;
    }

    function saveCachedShelf(cacheKey, cards) {
        if (!isSafeKey(cacheKey)) return;
        var now = Date.now();
        var compact = [];
        for (var i = 0; i < Math.min((cards || []).length, 40); i++) {
            var c = cards[i];
            compact.push({
                id: c.ytId,
                ytId: c.ytId,
                source: HISTORY_SOURCE,
                _yt_aicinema2: true,
                title: c.title,
                name: c.title,
                channel: c.channel || '',
                channelId: c.channelId || '',
                channelHandle: c.channelHandle || '',
                lengthSeconds: c.lengthSeconds || 0,
                lengthText: c.lengthText || '',
                viewCount: c.viewCount || 0,
                publishedText: c.publishedText || '',
                desc: cleanDescText(c.desc || '', 140),
                isHd: !!c.isHd,
                hasCaptions: !!c.hasCaptions,
                isWl: !!c.isWl,
                isMusic: !!c.isMusic,
                score: c.score || 0,
                img: c.img || '',
                poster: c.poster || '',
                background: c.background || ''
            });
        }
        var entry = { ts: now, cards: compact };
        mem_shelf_cache[cacheKey] = entry;

        var map = loadShelfCacheMap();
        map[cacheKey] = entry;
        var keys = [];
        for (var k in map) {
            if (isSafeKey(k) && Object.prototype.hasOwnProperty.call(map, k)) {
                if (!map[k] || (now - (map[k].ts || 0)) >= SHELF_CACHE_TTL) delete map[k];
                else keys.push(k);
            }
        }
        if (keys.length > SHELF_CACHE_LIMIT) {
            keys.sort(function (a, b) { return (map[b].ts || 0) - (map[a].ts || 0); });
            var trimmed = {};
            for (var j = 0; j < SHELF_CACHE_LIMIT; j++) {
                if (isSafeKey(keys[j])) trimmed[keys[j]] = map[keys[j]];
            }
            map = trimmed;
        }
        storageSet(SHELF_CACHE_KEY, map);
    }

    function saveVideoMeta(card) {
        if (!card || !isSafeKey(card.ytId)) return;
        var now = Date.now();
        var meta = {
            ts: now,
            ytId: card.ytId,
            title: card.title || '',
            channel: card.channel || '',
            lengthSeconds: card.lengthSeconds || 0,
            isMusic: !!card.isMusic,
            score: card.score || 0
        };
        mem_meta_cache[card.ytId] = meta;

        var raw = storageGet(META_CACHE_KEY, null);
        if (typeof raw === 'string') raw = safeJsonParse(raw, null);
        var map = (raw && typeof raw === 'object') ? raw : {};
        map[card.ytId] = meta;
        var keys = [];
        for (var k in map) {
            if (isSafeKey(k) && Object.prototype.hasOwnProperty.call(map, k)) {
                if (!map[k] || (now - (map[k].ts || 0)) >= META_CACHE_TTL) delete map[k];
                else keys.push(k);
            }
        }
        if (keys.length > META_CACHE_LIMIT) {
            keys.sort(function (a, b) { return (map[b].ts || 0) - (map[a].ts || 0); });
            var trimmed = {};
            for (var i = 0; i < META_CACHE_LIMIT; i++) {
                if (isSafeKey(keys[i])) trimmed[keys[i]] = map[keys[i]];
            }
            map = trimmed;
        }
        storageSet(META_CACHE_KEY, map);
    }

    function enqueueApi(taskFn) {
        api_queue.push(taskFn);
        runApiQueue();
    }

    function runApiQueue() {
        if (api_busy || !api_queue.length) return;
        var now = Date.now();
        var wait = Math.max(QUEUE_INTERVAL_MS - (now - api_last_ts), api_backoff_until - now);
        if (wait > 0) {
            setTimeout(runApiQueue, wait);
            return;
        }
        api_busy = true;
        api_last_ts = Date.now();
        var task = api_queue.shift();
        task(function (statusCode) {
            if (statusCode === 429 || statusCode === 403) {
                api_backoff_until = Date.now() + api_backoff_ms;
                api_backoff_ms = Math.min(30000, api_backoff_ms * 2);
            } else if (statusCode >= 200 && statusCode < 300) {
                api_backoff_ms = 2500;
            }
            api_busy = false;
            runApiQueue();
        });
    }

    function xhrJsonPost(url, bodyStr, timeoutMs, callback) {
        var xhr;
        var done = false;
        function finish(err, data, status) {
            if (done) return;
            done = true;
            callback(err, data, status || 0);
        }
        try { xhr = new XMLHttpRequest(); } catch (e) { return finish(e, null, 0); }
        try {
            xhr.open('POST', url, true);
            try { xhr.withCredentials = false; } catch (ewc) {}
            xhr.timeout = timeoutMs || TIMEOUT_MS;
            xhr.setRequestHeader('Content-Type', 'application/json');
        } catch (e2) { return finish(e2, null, 0); }
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;
            if (xhr.status >= 200 && xhr.status < 300) {
                var parsed = safeJsonParse(xhr.responseText || '{}', null);
                if (parsed === null || typeof parsed !== 'object') finish(new Error('invalid json'), null, xhr.status);
                else finish(null, parsed, xhr.status);
            } else {
                finish(new Error('HTTP ' + xhr.status), null, xhr.status);
            }
        };
        xhr.onerror = function () { finish(new Error('network'), null, 0); };
        xhr.ontimeout = function () { finish(new Error('timeout'), null, 0); };
        try { xhr.send(bodyStr); } catch (e3) { finish(e3, null, 0); }
    }

    function xhrGetText(url, timeoutMs, cb) {
        var xhr;
        var done = false;
        function finish(err, text, status) {
            if (done) return;
            done = true;
            cb(err, text, status || 0);
        }
        try { xhr = new XMLHttpRequest(); } catch (e) { return finish(e, null, 0); }
        try {
            xhr.open('GET', url, true);
            try { xhr.withCredentials = false; } catch (ewc) {}
            xhr.timeout = timeoutMs || WEB_SEARCH_TIMEOUT_MS;
        } catch (e2) { return finish(e2, null, 0); }
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;
            if (xhr.status >= 200 && xhr.status < 300) {
                finish(null, xhr.responseText || '', xhr.status);
            } else {
                finish(new Error('HTTP ' + xhr.status), null, xhr.status);
            }
        };
        xhr.onerror = function () { finish(new Error('network'), null, 0); };
        xhr.ontimeout = function () { finish(new Error('timeout'), null, 0); };
        try { xhr.send(null); } catch (e3) { finish(e3, null, 0); }
    }

    function extractYtInitialData(html) {
        if (!html || typeof html !== 'string') return null;
        var markers = [
            /var\s+ytInitialData\s*=/g,
            /window\s*\[\s*"ytInitialData"\s*\]\s*=/g,
            /window\s*\[\s*'ytInitialData'\s*\]\s*=/g,
            /\bytInitialData\s*=/g
        ];
        var start = -1;
        var p, m;
        for (p = 0; p < markers.length; p++) {
            markers[p].lastIndex = 0;
            while ((m = markers[p].exec(html)) !== null) {
                var pos = m.index + m[0].length;
                while (pos < html.length && /\s/.test(html.charAt(pos))) pos++;
                if (pos < html.length && html.charAt(pos) === '{') {
                    start = pos;
                    break;
                }
            }
            if (start !== -1) break;
        }
        if (start === -1) return null;

        var inStr = false;
        var quote = '';
        var escaped = false;
        var depth = 0;
        var end = -1;
        for (var i = start; i < html.length; i++) {
            var ch = html.charAt(i);
            if (inStr) {
                if (escaped) {
                    escaped = false;
                } else if (ch === '\\') {
                    escaped = true;
                } else if (ch === quote) {
                    inStr = false;
                    quote = '';
                }
            } else {
                if (ch === '"' || ch === "'") {
                    inStr = true;
                    quote = ch;
                } else if (ch === '{') {
                    depth++;
                } else if (ch === '}') {
                    depth--;
                    if (depth === 0) {
                        end = i;
                        break;
                    }
                }
            }
        }
        if (end === -1) return null;
        var jsonStr = html.substring(start, end + 1);
        var parsed = safeJsonParse(jsonStr, null);
        return (parsed && typeof parsed === 'object') ? parsed : null;
    }

    function buildProxyUrl(base, target) {
        if (!base) return target;
        if (base.indexOf('?') !== -1 || base.charAt(base.length - 1) === '=') {
            return base + encodeURIComponent(target);
        }
        return (base.charAt(base.length - 1) === '/' ? base : (base + '/')) + encodeURIComponent(target);
    }

    function postInnertubeJson(url, bodyObj, timeoutMs, callback) {
        var bodyStr = JSON.stringify(bodyObj);
        enqueueApi(function (release) {
            function done(err, json, status) {
                release(status || 0);
                callback(err, json);
            }

            if (isTvOrAndroid() && window.Lampa && Lampa.Reguest) {
                try {
                    var net = new Lampa.Reguest();
                    net.timeout(timeoutMs || TIMEOUT_MS);
                    net.native(url, function (raw) {
                        var parsed = typeof raw === 'object' ? raw : safeJsonParse(String(raw || '{}'), null);
                        if (parsed === null || typeof parsed !== 'object') done(new Error('invalid json'), null, 0);
                        else done(null, parsed, 200);
                    }, function () {
                        done(new Error('native fail'), null, 0);
                    }, bodyStr, {
                        headers: { 'Content-Type': 'application/json' },
                        dataType: 'text'
                    });
                    return;
                } catch (e) {}
            }

            var customProxy = getProxyBase();
            var candidates = [];
            if (customProxy) candidates.push(buildProxyUrl(customProxy, url));
            candidates.push(url);
            for (var p = 0; p < PROXY_FALLBACKS.length; p++) {
                candidates.push(buildProxyUrl(PROXY_FALLBACKS[p], url));
            }

            var idx = 0;
            function tryNext(lastErr, lastStatus) {
                if (idx >= candidates.length) {
                    done(lastErr || new Error('all transports failed'), null, lastStatus || 0);
                    return;
                }
                var target = candidates[idx++];
                xhrJsonPost(target, bodyStr, timeoutMs || TIMEOUT_MS, function (err, json, status) {
                    if (!err && json) return done(null, json, status || 200);
                    if (status === 429 || status === 403) return done(err, null, status);
                    tryNext(err, status);
                });
            }
            tryNext(null, 0);
        });
    }

    function parseInnertubeSearch(json) {
        var items = [];
        var continuation = '';
        if (!json || typeof json !== 'object') return { items: items, continuation: '' };

        var rawContents = [];
        try {
            var sl = json.contents && json.contents.twoColumnSearchResultsRenderer &&
                json.contents.twoColumnSearchResultsRenderer.primaryContents &&
                json.contents.twoColumnSearchResultsRenderer.primaryContents.sectionListRenderer;
            if (sl && sl.contents && sl.contents.length) {
                for (var s = 0; s < sl.contents.length; s++) {
                    var block = sl.contents[s];
                    if (block && block.itemSectionRenderer && block.itemSectionRenderer.contents) {
                        var list = block.itemSectionRenderer.contents;
                        for (var l = 0; l < list.length; l++) rawContents.push(list[l]);
                    } else if (block && block.continuationItemRenderer) {
                        rawContents.push(block);
                    }
                }
            }
        } catch (e) {}

        try {
            var cmds = json.onResponseReceivedCommands || [];
            for (var c = 0; c < cmds.length; c++) {
                var act = cmds[c] && cmds[c].appendContinuationItemsAction;
                if (act && act.continuationItems && act.continuationItems.length) {
                    for (var ci = 0; ci < act.continuationItems.length; ci++) {
                        var cb = act.continuationItems[ci];
                        if (cb && cb.itemSectionRenderer && cb.itemSectionRenderer.contents) {
                            var clist = cb.itemSectionRenderer.contents;
                            for (var cl = 0; cl < clist.length; cl++) rawContents.push(clist[cl]);
                        } else if (cb && cb.continuationItemRenderer) {
                            rawContents.push(cb);
                        }
                    }
                }
            }
        } catch (e2) {}

        for (var i = 0; i < rawContents.length; i++) {
            var entry = rawContents[i];
            if (!entry) continue;
            if (entry.continuationItemRenderer && entry.continuationItemRenderer.continuationEndpoint &&
                entry.continuationItemRenderer.continuationEndpoint.continuationCommand) {
                var tok = entry.continuationItemRenderer.continuationEndpoint.continuationCommand.token;
                if (tok && !continuation) continuation = String(tok);
                continue;
            }
            if (entry.reelItemRenderer || entry.shortsLockupViewModel) continue;
            var vr = entry.videoRenderer;
            if (!vr || !vr.videoId || !YT_ID_RE.test(vr.videoId)) continue;

            var ytId = String(vr.videoId);
            var title = getTextFromRuns(vr.title);
            var channel = getTextFromRuns(vr.ownerText || vr.longBylineText || vr.shortBylineText);
            var channelId = '';
            var channelHandle = '';
            var bylineNode = (vr.ownerText && vr.ownerText.runs && vr.ownerText.runs[0]) ||
                (vr.longBylineText && vr.longBylineText.runs && vr.longBylineText.runs[0]) || null;
            if (bylineNode && bylineNode.navigationEndpoint && bylineNode.navigationEndpoint.browseEndpoint) {
                channelId = String(bylineNode.navigationEndpoint.browseEndpoint.browseId || '');
                channelHandle = String(bylineNode.navigationEndpoint.browseEndpoint.canonicalBaseUrl || '');
            }

            var lenText = getTextFromRuns(vr.lengthText);
            if (!lenText && vr.thumbnailOverlays && vr.thumbnailOverlays.length) {
                for (var o = 0; o < vr.thumbnailOverlays.length; o++) {
                    var ts = vr.thumbnailOverlays[o] && vr.thumbnailOverlays[o].thumbnailOverlayTimeStatusRenderer;
                    if (ts && ts.text) {
                        var tmp = getTextFromRuns(ts.text);
                        if (/\d+:\d+/.test(tmp)) { lenText = tmp; break; }
                    }
                }
            }
            var lenSec = parseDurationText(lenText);

            var viewText = getTextFromRuns(vr.viewCountText || vr.shortViewCountText);
            var viewCount = parseViewCount(viewText);
            var pubText = getTextFromRuns(vr.publishedTimeText);
            var ageDays = parsePublishedAgeDays(pubText);

            var desc = '';
            if (vr.detailedMetadataSnippets && vr.detailedMetadataSnippets.length) {
                desc = getTextFromRuns(vr.detailedMetadataSnippets[0].snippetText);
            } else if (vr.descriptionSnippet) {
                desc = getTextFromRuns(vr.descriptionSnippet);
            }

            var verified = false;
            var ob = vr.ownerBadges || [];
            for (var b = 0; b < ob.length; b++) {
                var obs = ob[b] && ob[b].metadataBadgeRenderer && String(ob[b].metadataBadgeRenderer.style || '');
                if (obs.indexOf('VERIFIED') !== -1) verified = true;
            }

            var isHd = false;
            var hasCaptions = false;
            var badgeParts = [];
            var badges = vr.badges || [];
            for (var bi = 0; bi < badges.length; bi++) {
                var lbl = badges[bi] && badges[bi].metadataBadgeRenderer && String(badges[bi].metadataBadgeRenderer.label || '');
                if (!lbl) continue;
                badgeParts.push(lbl);
                var up = lbl.toUpperCase();
                if (up === '4K' || up === 'UHD' || up === 'HD' || up.indexOf('1080') !== -1) isHd = true;
                if (up === 'CC' || up.indexOf('SUBTITLE') !== -1 || up.indexOf('СУБТИТР') !== -1) hasCaptions = true;
            }

            var thumbs = (vr.thumbnail && vr.thumbnail.thumbnails) || [];
            var poster = 'https://i.ytimg.com/vi/' + ytId + '/hqdefault.jpg';

            items.push({
                id: ytId,
                ytId: ytId,
                source: HISTORY_SOURCE,
                _yt_aicinema2: true,
                title: title || ytId,
                name: title || ytId,
                channel: channel,
                channelId: channelId,
                channelHandle: channelHandle,
                verified: verified,
                isHd: isHd,
                hasCaptions: hasCaptions,
                badgeText: badgeParts.join(' '),
                lengthText: lenSec > 0 ? formatTime(lenSec) : lenText,
                lengthSeconds: lenSec,
                viewCountText: viewText,
                viewCount: viewCount,
                publishedText: pubText,
                ageDays: ageDays,
                desc: desc,
                thumbnails: thumbs,
                img: poster,
                poster: poster,
                background: poster,
                _raw: entry
            });
        }

        return { items: items, continuation: continuation };
    }

    function getInvidiousInstances(callback) {
        var now = Date.now();
        if (inv_instances_mem && inv_instances_mem.length && (now - inv_instances_ts) < INVIDIOUS_CACHE_TTL) {
            return callback(inv_instances_mem.slice());
        }

        var cached = storageGet(INVIDIOUS_CACHE_KEY, null);
        if (typeof cached === 'string') cached = safeJsonParse(cached, null);
        if (cached && typeof cached === 'object' && cached.ts && (now - cached.ts) < INVIDIOUS_CACHE_TTL && Array.isArray(cached.list)) {
            var validCached = [];
            var seenCached = {};
            for (var ci = 0; ci < cached.list.length; ci++) {
                var cu = sanitizeInvidiousOrigin(cached.list[ci]);
                if (cu && isSafeKey(cu) && !seenCached[cu]) {
                    seenCached[cu] = true;
                    validCached.push(cu);
                }
            }
            if (validCached.length) {
                inv_instances_mem = validCached;
                inv_instances_ts = cached.ts;
                return callback(validCached.slice());
            }
        }

        inv_fetch_cbs.push(callback);
        if (inv_fetch_inflight) return;
        inv_fetch_inflight = true;

        xhrGetText(INVIDIOUS_REGISTRY_URL, INVIDIOUS_TIMEOUT_MS, function (err, text) {
            var live = [];
            var seen = {};
            var registryOk = false;

            if (!err && text) {
                var arr = safeJsonParse(text, null);
                if (Array.isArray(arr)) {
                    for (var i = 0; i < arr.length && live.length < 6; i++) {
                        var entry = arr[i];
                        if (!Array.isArray(entry) || entry.length < 2 || !entry[1] || typeof entry[1] !== 'object') continue;
                        if (!entry[1].api || entry[1].type !== 'https') continue;
                        var origin = sanitizeInvidiousOrigin(entry[1].uri);
                        if (origin && isSafeKey(origin) && !seen[origin]) {
                            seen[origin] = true;
                            live.push(origin);
                        }
                    }
                    if (live.length) registryOk = true;
                }
            }

            var out = live.slice();
            for (var s = 0; s < INVIDIOUS_SEED_INSTANCES.length; s++) {
                var seed = sanitizeInvidiousOrigin(INVIDIOUS_SEED_INSTANCES[s]);
                if (seed && isSafeKey(seed) && !seen[seed]) {
                    seen[seed] = true;
                    out.push(seed);
                }
            }

            inv_instances_mem = out;
            if (registryOk) {
                inv_instances_ts = Date.now();
                storageSet(INVIDIOUS_CACHE_KEY, { ts: inv_instances_ts, list: out });
            } else {
                inv_instances_ts = Date.now() - INVIDIOUS_CACHE_TTL + 60000;
            }

            var cbs = inv_fetch_cbs.slice();
            inv_fetch_cbs = [];
            inv_fetch_inflight = false;
            for (var k = 0; k < cbs.length; k++) {
                try { cbs[k](out.slice()); } catch (e) {}
            }
        });
    }

    function parseInvidiousSearch(json) {
        var items = [];
        if (!Array.isArray(json)) return { items: items, continuation: '' };

        var maxItems = Math.min(json.length, 40);
        var nowSec = Date.now() / 1000;
        for (var i = 0; i < maxItems; i++) {
            var v = json[i];
            if (!v || typeof v !== 'object') continue;
            if (v.type && v.type !== 'video') continue;
            if (v.liveNow || v.isUpcoming) continue;

            var ytId = String(v.videoId || '');
            if (!YT_ID_RE.test(ytId) || !isSafeKey(ytId)) continue;

            var title = stripTags(v.title || '') || ytId;
            var channel = stripTags(v.author || '');
            var channelId = String(v.authorId || '');
            var channelHandle = String(v.authorUrl || '');
            var verified = !!v.authorVerified;
            var lenSec = parseInt(v.lengthSeconds, 10) || 0;
            var viewCount = parseInt(v.viewCount, 10) || 0;
            var pubText = stripTags(v.publishedText || '');
            var ageDays = parsePublishedAgeDays(pubText);
            if (ageDays === 9999 && typeof v.published === 'number' && v.published > 0) {
                ageDays = Math.max(0, Math.floor((nowSec - v.published) / 86400));
            }
            var desc = stripTags(v.description || '');
            var isHd = !!(v.is4k || v.is8k);
            var hasCaptions = !!v.hasCaptions;
            var poster = 'https://i.ytimg.com/vi/' + ytId + '/hqdefault.jpg';

            var thumbs = [];
            if (Array.isArray(v.videoThumbnails)) {
                for (var t = 0; t < v.videoThumbnails.length; t++) {
                    var vt = v.videoThumbnails[t];
                    if (vt && vt.width > 0 && vt.height > 0) {
                        thumbs.push({ width: vt.width, height: vt.height });
                    }
                }
            }

            items.push({
                id: ytId,
                ytId: ytId,
                source: HISTORY_SOURCE,
                _yt_aicinema2: true,
                title: title,
                name: title,
                channel: channel,
                channelId: channelId,
                channelHandle: channelHandle,
                verified: verified,
                isHd: isHd,
                hasCaptions: hasCaptions,
                badgeText: isHd ? 'HD' : '',
                lengthText: lenSec > 0 ? formatTime(lenSec) : '',
                lengthSeconds: lenSec,
                viewCountText: viewCount ? String(viewCount) : '',
                viewCount: viewCount,
                publishedText: pubText,
                ageDays: ageDays,
                desc: desc,
                thumbnails: thumbs,
                img: poster,
                poster: poster,
                background: poster,
                _raw: v
            });
        }

        return { items: items, continuation: '' };
    }

    function webSearchGet(query, page, callback) {
        if (typeof page === 'function') {
            callback = page;
            page = 1;
        }
        var pNum = parseInt(page, 10) || 1;
        if (pNum < 1) pNum = 1;
        var qStr = String(query || '');
        var target = 'https://www.youtube.com/results?search_query=' +
            encodeURIComponent(qStr) +
            '&sp=EgIQAQ%253D%253D&hl=' +
            encodeURIComponent(getLampaLang());
        var customProxy = getProxyBase();

        enqueueApi(function (release) {
            var finished = false;
            function finish(err, result, status) {
                if (finished) return;
                finished = true;
                release(status || 0);
                if (err || !result) {
                    callback(err || new Error('web search failed'), { items: [], continuation: '' });
                } else {
                    callback(null, result);
                }
            }

            function tryWebProxies(lastErr, lastStatus) {
                if (pNum > 1) {
                    return finish(lastErr || new Error('web proxy pagination unsupported'), null, lastStatus || 0);
                }
                var pIdx = 0;
                function nextProxy(err, status) {
                    if (pIdx >= WEB_SEARCH_PROXIES.length) {
                        return finish(err || lastErr || new Error('all web proxies failed'), null, status || lastStatus || 0);
                    }
                    var proxyUrl = WEB_SEARCH_PROXIES[pIdx++] + encodeURIComponent(target);
                    xhrGetText(proxyUrl, WEB_SEARCH_TIMEOUT_MS, function (gErr, html, gStatus) {
                        if (!gErr && html) {
                            var data = extractYtInitialData(html);
                            if (data) return finish(null, parseInnertubeSearch(data), gStatus || 200);
                            return nextProxy(new Error('ytInitialData missing'), gStatus || 0);
                        }
                        nextProxy(gErr, gStatus);
                    });
                }
                nextProxy(lastErr, lastStatus);
            }

            function tryInvidious(lastErr, lastStatus) {
                getInvidiousInstances(function (instances) {
                    var iIdx = 0;
                    function nextInv(err, status) {
                        if (iIdx >= instances.length) {
                            return tryWebProxies(err || lastErr, status || lastStatus);
                        }
                        var invUrl = instances[iIdx++] + '/api/v1/search?q=' + encodeURIComponent(qStr) + '&type=video' + (pNum > 1 ? ('&page=' + pNum) : '');
                        xhrGetText(invUrl, INVIDIOUS_TIMEOUT_MS, function (gErr, text, gStatus) {
                            if (!gErr && text) {
                                var arr = safeJsonParse(text, null);
                                if (Array.isArray(arr) && arr.length > 0) {
                                    return finish(null, parseInvidiousSearch(arr), gStatus || 200);
                                }
                                return nextInv(new Error('invidious empty'), gStatus || 0);
                            }
                            nextInv(gErr, gStatus);
                        });
                    }
                    nextInv(lastErr, lastStatus);
                });
            }

            if (customProxy && pNum === 1) {
                var customUrl = buildProxyUrl(customProxy, target);
                xhrGetText(customUrl, WEB_SEARCH_TIMEOUT_MS, function (err, html, status) {
                    if (!err && html) {
                        var data = extractYtInitialData(html);
                        if (data) return finish(null, parseInnertubeSearch(data), status || 200);
                        return tryInvidious(new Error('ytInitialData missing'), status || 0);
                    }
                    tryInvidious(err, status);
                });
            } else {
                tryInvidious(null, 0);
            }
        });
    }

    function ytSearchPage(query, pageOrToken, callback) {
        if (!isTvOrAndroid()) {
            var webPage = 1;
            if (typeof pageOrToken === 'number') webPage = pageOrToken;
            else if (typeof pageOrToken === 'string' && /^\d+$/.test(pageOrToken)) webPage = parseInt(pageOrToken, 10);
            if (!webPage || webPage < 1) webPage = 1;
            return webSearchGet(query, webPage, callback);
        }
        var continuation = (typeof pageOrToken === 'string') ? pageOrToken : '';
        var lang = getLampaLang();
        var body = {
            context: {
                client: {
                    clientName: 'WEB',
                    clientVersion: '2.20250101.01.00',
                    hl: lang,
                    gl: lang === 'en' ? 'US' : lang.toUpperCase()
                }
            }
        };
        if (continuation) {
            body.continuation = continuation;
        } else {
            body.query = String(query || '');
            body.params = YT_VIDEO_FILTER_PARAMS;
        }
        postInnertubeJson(YT_SEARCH_URL, body, TIMEOUT_MS, function (err, json) {
            if (err || !json) return callback(err || new Error('search failed'), { items: [], continuation: '' });
            callback(null, parseInnertubeSearch(json));
        });
    }

    function expandSectionQueries(baseQueries, isMusic) {
        var base = Array.isArray(baseQueries) ? baseQueries : [];
        var mods = isMusic
            ? ['AI generated', 'Kling AI', 'Runway', 'Sora', 'Midjourney', 'Luma AI', 'Seedance', 'AI visualizer', 'made with AI', '2026', '2025']
            : ['AI generated', 'Kling AI', 'Runway Gen 3', 'Sora', 'Veo 3', 'Seedance', 'Higgsfield', 'Luma AI', 'Midjourney', 'made with AI', '2026', '2025'];
        var out = [];
        var seen = {};
        function pushQ(q) {
            var s = trimStr(q);
            if (!s || out.length >= 60) return;
            var key = s.toLowerCase();
            if (!isSafeKey(key) || seen[key]) return;
            seen[key] = true;
            out.push(s);
        }
        var i, m;
        for (i = 0; i < base.length; i++) pushQ(base[i]);
        for (m = 0; m < mods.length && out.length < 60; m++) {
            for (i = 0; i < base.length && out.length < 60; i++) {
                var b = trimStr(base[i]);
                if (!b) continue;
                if (b.toLowerCase().indexOf(mods[m].toLowerCase()) !== -1) continue;
                pushQ(b + ' ' + mods[m]);
            }
        }
        return out;
    }

    function sanitizeCdnCatalog(raw) {
        if (!raw || typeof raw !== 'object' || raw.version !== 1) return null;
        if (!raw.shelves || typeof raw.shelves !== 'object') return null;

        var channels = {};
        if (Array.isArray(raw.channels)) {
            for (var ci = 0; ci < raw.channels.length && ci < 2000; ci++) {
                var ch = raw.channels[ci];
                if (!ch || typeof ch !== 'object') continue;
                var cid = String(ch.id || '');
                if (!UC_ID_RE.test(cid) || !isSafeKey(cid)) continue;
                channels[cid] = cleanDescText(ch.name || cid, 64);
            }
        }

        var shelves = {};
        var total = 0;
        for (var sid in raw.shelves) {
            if (!isSafeKey(sid) || !Object.prototype.hasOwnProperty.call(raw.shelves, sid)) continue;
            var arr = raw.shelves[sid];
            if (!Array.isArray(arr)) continue;
            var out = [];
            for (var i = 0; i < arr.length && i < 60; i++) {
                var it = arr[i];
                if (!it || typeof it !== 'object') continue;
                var vid = String(it.id || '');
                if (!YT_ID_RE.test(vid) || !isSafeKey(vid)) continue;
                var title = cleanDescText(it.t || vid, 140) || vid;
                var cname = cleanDescText(it.c || '', 64);
                var icid = String(it.cid || '');
                if (icid && !UC_ID_RE.test(icid)) icid = '';
                var lenSec = parseInt(it.l, 10) || 0;
                if (lenSec > 0 && lenSec < 90) continue;
                var views = parseInt(it.v, 10) || 0;
                var desc = cleanDescText(it.d || '', 140);
                if (!desc && cname) {
                    desc = cname + (lenSec > 0 ? (' · ' + formatTime(lenSec)) : '');
                }
                var poster = 'https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg';
                out.push({
                    id: vid,
                    ytId: vid,
                    source: HISTORY_SOURCE,
                    _yt_aicinema2: true,
                    title: title,
                    name: title,
                    channel: cname,
                    channelId: icid,
                    channelHandle: '',
                    desc: desc,
                    lengthSeconds: lenSec,
                    lengthText: lenSec > 0 ? formatTime(lenSec) : '',
                    viewCount: views,
                    viewCountText: views ? String(views) : '',
                    publishedText: cleanDescText(it.p || '', 32),
                    isHd: !!it.hd,
                    hasCaptions: false,
                    isWl: !!it.wl || !!(icid && isSafeKey(icid) && channels[icid]),
                    isMusic: !!it.m,
                    score: it.wl ? 85 : 75,
                    img: poster,
                    poster: poster,
                    background: poster
                });
                total++;
            }
            if (out.length) shelves[sid] = out;
        }
        if (total === 0) return null;
        return { version: 1, channels: channels, shelves: shelves, total: total };
    }

    function applyCdnTrustedChannels(cat) {
        if (!cat || !cat.channels) return;
        for (var cid in cat.channels) {
            if (isSafeKey(cid) && Object.prototype.hasOwnProperty.call(cat.channels, cid) && UC_ID_RE.test(cid)) {
                cdn_trusted_channels[cid] = cat.channels[cid];
            }
        }
    }

    function loadCdnCatalog(callback) {
        var now = Date.now();
        if (cdn_catalog_mem && (now - cdn_catalog_ts) < CATALOG_CACHE_TTL) {
            return callback(cdn_catalog_mem);
        }

        var cached = storageGet(CATALOG_CACHE_KEY, null);
        if (typeof cached === 'string') cached = safeJsonParse(cached, null);
        if (cached && typeof cached === 'object' && cached.ts && (now - cached.ts) < CATALOG_CACHE_TTL && cached.data) {
            var validCached = sanitizeCdnCatalog(cached.data);
            if (validCached) {
                cdn_catalog_mem = validCached;
                cdn_catalog_ts = cached.ts;
                applyCdnTrustedChannels(validCached);
                return callback(validCached);
            }
        }

        cdn_catalog_cbs.push(callback);
        if (cdn_catalog_inflight) return;
        cdn_catalog_inflight = true;

        var uIdx = 0;
        function flush(cat) {
            var cbs = cdn_catalog_cbs.slice();
            cdn_catalog_cbs = [];
            cdn_catalog_inflight = false;
            for (var k = 0; k < cbs.length; k++) {
                try { cbs[k](cat); } catch (e) {}
            }
        }

        function tryNext() {
            if (uIdx >= CATALOG_URLS.length) {
                cdn_catalog_ts = Date.now() - CATALOG_CACHE_TTL + 120000;
                return flush(null);
            }
            var url = CATALOG_URLS[uIdx++];
            xhrGetText(url, CATALOG_TIMEOUT_MS, function (err, text) {
                if (!err && text) {
                    var parsed = safeJsonParse(text, null);
                    var clean = sanitizeCdnCatalog(parsed);
                    if (clean) {
                        cdn_catalog_mem = clean;
                        cdn_catalog_ts = Date.now();
                        applyCdnTrustedChannels(clean);
                        storageSet(CATALOG_CACHE_KEY, { ts: cdn_catalog_ts, data: parsed });
                        return flush(clean);
                    }
                }
                tryNext();
            });
        }
        tryNext();
    }

    function toBrowseId(id) {
        var s = trimStr(String(id || ''));
        if (!s) return '';
        if (s.indexOf('VL') === 0) {
            var rest = s.substring(2);
            return PL_ID_RE.test(rest) ? s : '';
        }
        if (UC_ID_RE.test(s)) return 'VLUULF' + s.substring(2);
        if (PL_ID_RE.test(s)) return 'VL' + s;
        return '';
    }

    function cleanPlaylistIdForWeb(id) {
        var s = trimStr(String(id || ''));
        if (s.indexOf('VL') === 0) s = s.substring(2);
        if (UC_ID_RE.test(s)) return 'UULF' + s.substring(2);
        if (PL_ID_RE.test(s)) return s;
        return '';
    }

    function findPlaylistContents(node, depth) {
        var d = depth || 0;
        if (!node || typeof node !== 'object' || d > 18) return null;
        if (node.playlistVideoListRenderer && Array.isArray(node.playlistVideoListRenderer.contents)) {
            return node.playlistVideoListRenderer.contents;
        }
        if (Array.isArray(node)) {
            for (var i = 0; i < node.length; i++) {
                var r = findPlaylistContents(node[i], d + 1);
                if (r) return r;
            }
        } else {
            for (var key in node) {
                if (isSafeKey(key) && Object.prototype.hasOwnProperty.call(node, key)) {
                    var found = findPlaylistContents(node[key], d + 1);
                    if (found) return found;
                }
            }
        }
        return null;
    }

    function extractBrowseToken(cir) {
        var ep = cir && cir.continuationEndpoint;
        if (!ep) return '';
        if (ep.continuationCommand && ep.continuationCommand.token) {
            return String(ep.continuationCommand.token);
        }
        if (ep.commandExecutorCommand && Array.isArray(ep.commandExecutorCommand.commands)) {
            var cmds = ep.commandExecutorCommand.commands;
            for (var i = 0; i < cmds.length; i++) {
                if (cmds[i] && cmds[i].continuationCommand && cmds[i].continuationCommand.token) {
                    return String(cmds[i].continuationCommand.token);
                }
            }
        }
        return '';
    }

    function parseBrowsePlaylist(json) {
        var items = [];
        var rawList = [];
        var nextToken = '';
        var i;

        if (json && Array.isArray(json.onResponseReceivedActions)) {
            for (i = 0; i < json.onResponseReceivedActions.length; i++) {
                var act = json.onResponseReceivedActions[i];
                if (act && act.appendContinuationItemsAction && Array.isArray(act.appendContinuationItemsAction.continuationItems)) {
                    rawList = rawList.concat(act.appendContinuationItemsAction.continuationItems);
                }
            }
        }
        if (!rawList.length) {
            rawList = findPlaylistContents(json, 0) || [];
        }

        for (i = 0; i < rawList.length; i++) {
            var entry = rawList[i];
            if (!entry) continue;
            if (entry.playlistVideoRenderer) {
                var vr = entry.playlistVideoRenderer;
                var vid = String(vr.videoId || '');
                if (!YT_ID_RE.test(vid) || !isSafeKey(vid) || vr.isPlayable === false) continue;
                var title = getTextFromRuns(vr.title) || vid;
                var ch = '';
                var cid = '';
                var handle = '';
                if (vr.shortBylineText && vr.shortBylineText.runs && vr.shortBylineText.runs.length) {
                    var run = vr.shortBylineText.runs[0];
                    ch = stripTags(run.text || '');
                    if (run.navigationEndpoint && run.navigationEndpoint.browseEndpoint) {
                        cid = String(run.navigationEndpoint.browseEndpoint.browseId || '');
                        handle = String(run.navigationEndpoint.browseEndpoint.canonicalBaseUrl || '');
                    }
                }
                var lenSec = parseInt(vr.lengthSeconds, 10) || parseDurationText(getTextFromRuns(vr.lengthText));
                var poster = 'https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg';
                items.push({
                    id: vid,
                    ytId: vid,
                    source: HISTORY_SOURCE,
                    _yt_aicinema2: true,
                    title: title,
                    name: title,
                    channel: ch,
                    channelId: cid,
                    channelHandle: handle,
                    verified: false,
                    isHd: false,
                    hasCaptions: false,
                    badgeText: '',
                    lengthText: lenSec > 0 ? formatTime(lenSec) : '',
                    lengthSeconds: lenSec,
                    viewCountText: '',
                    viewCount: 0,
                    publishedText: '',
                    ageDays: 9999,
                    desc: ch ? (ch + (lenSec > 0 ? (' · ' + formatTime(lenSec)) : '')) : '',
                    thumbnails: [],
                    img: poster,
                    poster: poster,
                    background: poster,
                    _raw: entry
                });
            } else if (entry.continuationItemRenderer) {
                var tok = extractBrowseToken(entry.continuationItemRenderer);
                if (tok && !nextToken) nextToken = tok;
            }
        }
        return { items: items, continuation: nextToken };
    }

    function ytBrowsePlaylist(idOrPlaylist, tokenOrPage, callback) {
        if (!isTvOrAndroid()) {
            var plWeb = cleanPlaylistIdForWeb(idOrPlaylist);
            if (!plWeb) return callback(new Error('invalid playlist id'), { items: [], continuation: '' });
            var pNum = (typeof tokenOrPage === 'number') ? tokenOrPage : (parseInt(tokenOrPage, 10) || 1);
            if (pNum < 1) pNum = 1;
            getInvidiousInstances(function (instances) {
                var idx = 0;
                function next() {
                    if (idx >= instances.length) {
                        return callback(new Error('invidious playlist failed'), { items: [], continuation: '' });
                    }
                    var url = instances[idx++] + '/api/v1/playlists/' + encodeURIComponent(plWeb) + (pNum > 1 ? ('?page=' + pNum) : '');
                    xhrGetText(url, INVIDIOUS_TIMEOUT_MS, function (err, text) {
                        if (!err && text) {
                            var obj = safeJsonParse(text, null);
                            if (obj && Array.isArray(obj.videos) && obj.videos.length) {
                                return callback(null, parseInvidiousSearch(obj.videos));
                            }
                        }
                        next();
                    });
                }
                next();
            });
            return;
        }

        var continuation = (typeof tokenOrPage === 'string') ? tokenOrPage : '';
        var lang = getLampaLang();
        var body = {
            context: {
                client: {
                    clientName: 'WEB',
                    clientVersion: '2.20261201.00.00',
                    hl: lang,
                    gl: lang === 'en' ? 'US' : lang.toUpperCase()
                }
            }
        };
        if (continuation) {
            body.continuation = continuation;
        } else {
            var browseId = toBrowseId(idOrPlaylist);
            if (!browseId) return callback(new Error('invalid browse id'), { items: [], continuation: '' });
            body.browseId = browseId;
        }
        postInnertubeJson(YT_BROWSE_URL, body, TIMEOUT_MS, function (err, json) {
            if (err || !json) return callback(err || new Error('browse failed'), { items: [], continuation: '' });
            callback(null, parseBrowsePlaylist(json));
        });
    }

    function fetchShelfCards(shelfDef, callback, opts) {
        var o = opts || {};
        var mode = o.mode || getSettingFilterMode();
        var lang = getLampaLang();
        var cacheKey = (shelfDef.id || 'q') + '_' + mode + '_' + lang;
        if (!o.skipCache) {
            var cached = getCachedShelf(cacheKey);
            if (cached && cached.length) return callback(null, cached.slice());
        }

        function runLiveSearch() {
            var queries = shelfDef.queries || [];
            if (!queries.length) return callback(null, []);

            var rawItems = [];
            var qIdx = 0;
            var pageCount = 0;

            function finish() {
                var filtered = filterAndScoreShelf(rawItems, shelfDef, { mode: mode, isMusic: !!shelfDef.isMusic });
                if (filtered.length) {
                    saveCachedShelf(cacheKey, filtered);
                    for (var i = 0; i < Math.min(filtered.length, 15); i++) saveVideoMeta(filtered[i]);
                }
                callback(null, filtered);
            }

            function runNextQuery() {
                if (qIdx >= queries.length || pageCount >= MAX_PAGES_PER_SHELF) {
                    return finish();
                }
                var q = queries[qIdx++];
                pageCount++;
                ytSearchPage(q, '', function (err, res) {
                    if (!err && res && res.items && res.items.length) {
                        for (var i = 0; i < res.items.length; i++) rawItems.push(res.items[i]);
                    }
                    if (rawItems.length >= 30 || qIdx >= queries.length || pageCount >= MAX_PAGES_PER_SHELF) {
                        finish();
                    } else {
                        runNextQuery();
                    }
                });
            }
            runNextQuery();
        }

        if (!o.skipCatalog && shelfDef && shelfDef.id) {
            loadCdnCatalog(function (cat) {
                if (cat && cat.shelves && isSafeKey(shelfDef.id) && Array.isArray(cat.shelves[shelfDef.id]) && cat.shelves[shelfDef.id].length) {
                    var list = cat.shelves[shelfDef.id].slice();
                    saveCachedShelf(cacheKey, list);
                    return callback(null, list);
                }
                runLiveSearch();
            });
            return;
        }
        runLiveSearch();
    }

    function fetchSearchQuery(query, isMusic, callback) {
        var q = trimStr(query);
        if (!q) return callback(null, []);
        var mode = getSettingFilterMode();
        var cacheKey = 'srch_' + q.toLowerCase().substring(0, 40) + '_' + (isMusic ? 'm' : 'v') + '_' + mode + '_' + getLampaLang();
        var cached = getCachedShelf(cacheKey);
        if (cached && cached.length) return callback(null, cached.slice());

        var fakeShelf = { id: 'search', isMusic: !!isMusic, queries: [q] };
        ytSearchPage(q, '', function (err, res) {
            if (err || !res) return callback(err || new Error('search fail'), []);
            var filtered = filterAndScoreShelf(res.items || [], fakeShelf, { mode: mode, isMusic: !!isMusic });
            if (filtered.length) saveCachedShelf(cacheKey, filtered);
            callback(null, filtered);
        });
    }

    function getRecentList() {
        var arr = storageGet(RECENT_KEY, []);
        if (typeof arr === 'string') arr = safeJsonParse(arr, []);
        return Array.isArray(arr) ? arr : [];
    }

    function saveRecentCard(card) {
        if (!card || !card.ytId) return;
        var ytId = String(card.ytId);
        if (isSafeKey(ytId)) opened_yt_ids[ytId] = true;
        var title = stripTags(card.title || card.name || MENU_TITLE) || MENU_TITLE;
        var poster = safeHttpUrl(card.img || card.poster || ('https://i.ytimg.com/vi/' + ytId + '/hqdefault.jpg'));
        var item = {
            id: ytId,
            ytId: ytId,
            source: HISTORY_SOURCE,
            _yt_aicinema2: true,
            title: title,
            name: title,
            channel: String(card.channel || ''),
            lengthSeconds: parseInt(card.lengthSeconds, 10) || 0,
            lengthText: String(card.lengthText || ''),
            isHd: !!card.isHd,
            isWl: !!card.isWl,
            isMusic: !!card.isMusic,
            score: parseInt(card.score, 10) || 0,
            img: poster,
            poster: safeHttpUrl(card.poster || poster),
            background: safeHttpUrl(card.background || poster)
        };
        var list = getRecentList();
        var out = [item];
        for (var i = 0; i < list.length; i++) {
            if (list[i] && String(list[i].ytId || list[i].id) !== ytId) out.push(list[i]);
            if (out.length >= RECENT_LIMIT) break;
        }
        storageSet(RECENT_KEY, out);
    }

    function seedOpenedIdsFromRecent() {
        var list = getRecentList();
        for (var i = 0; i < list.length; i++) {
            var id = list[i] && String(list[i].ytId || list[i].id || '');
            if (isSafeKey(id)) opened_yt_ids[id] = true;
        }
    }

    function isOwnHistoryItem(card) {
        if (!card) return false;
        if (card.source === HISTORY_SOURCE) return true;
        if (card._yt_aicinema2 === true) return true;
        var id = String(card.ytId || card.id || '');
        if (isSafeKey(id) && opened_yt_ids[id]) return true;
        return false;
    }

    function purgeGlobalFavoriteHistory() {
        try {
            var fav = storageGet('favorite', null);
            if (typeof fav === 'string') fav = safeJsonParse(fav, null);
            if (!fav || typeof fav !== 'object') return;
            var cards = Array.isArray(fav.card) ? fav.card : [];
            var ownIds = {};
            var keepIds = {};
            var i;
            for (i = 0; i < cards.length; i++) {
                if (cards[i] && (cards[i].source === HISTORY_SOURCE || cards[i]._yt_aicinema2 === true)) {
                    var oid = String(cards[i].id);
                    if (isSafeKey(oid)) ownIds[oid] = true;
                }
            }
            var otherKeys = ['book', 'like', 'wath'];
            for (var k = 0; k < otherKeys.length; k++) {
                var arr = Array.isArray(fav[otherKeys[k]]) ? fav[otherKeys[k]] : [];
                for (i = 0; i < arr.length; i++) {
                    var kid = String(arr[i]);
                    if (isSafeKey(kid)) keepIds[kid] = true;
                }
            }
            var changed = false;
            var histKeys = ['history', 'viewed', 'continued'];
            for (var h = 0; h < histKeys.length; h++) {
                var hk = histKeys[h];
                if (!Array.isArray(fav[hk])) continue;
                var nextArr = [];
                for (i = 0; i < fav[hk].length; i++) {
                    var hid = String(fav[hk][i]);
                    if (isSafeKey(hid) && ownIds[hid]) { changed = true; continue; }
                    nextArr.push(fav[hk][i]);
                }
                if (nextArr.length !== fav[hk].length) fav[hk] = nextArr;
            }
            if (changed) {
                fav.card = cards.filter(function (c) {
                    if (!c || (c.source !== HISTORY_SOURCE && c._yt_aicinema2 !== true)) return true;
                    var cid = String(c.id);
                    return isSafeKey(cid) && !!keepIds[cid];
                });
                storageSet('favorite', fav);
            }
        } catch (e) {}
    }

    function installHistoryIsolation() {
        seedOpenedIdsFromRecent();
        window.__lampa_isolated_sources = window.__lampa_isolated_sources || {};
        window.__lampa_isolated_sources[HISTORY_SOURCE] = true;
        if (window.Lampa && Lampa.Favorite && typeof Lampa.Favorite.add === 'function' && !Lampa.Favorite.add.__ytAic2Wrapped) {
            var prevAdd = Lampa.Favorite.add;
            var wrappedAdd = function (where, card) {
                if (isOwnHistoryItem(card) && (where === 'history' || where === 'viewed' || where === 'continued')) {
                    if (where === 'history') saveRecentCard(card);
                    return;
                }
                return prevAdd.apply(this, arguments);
            };
            wrappedAdd.__ytAic2Wrapped = true;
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

    function pickBestAudioUrl(streamingData, prefLang) {
        var targets = getTargetAudioLangs(prefLang);
        var pf = (streamingData && streamingData.formats) || [];
        var best = null;
        for (var i = 0; i < pf.length; i++) {
            var f = pf[i];
            if (!f || !f.url || f.signatureCipher) continue;
            var mime = String(f.mimeType || '').toLowerCase();
            if (/av01|vp09|vp9/.test(mime)) continue;
            if (mime.indexOf('video/mp4') === -1) continue;
            if (!best || (parseInt(f.height, 10) || 0) > (parseInt(best.height, 10) || 0)) best = f;
        }
        var af = (streamingData && streamingData.adaptiveFormats) || [];
        var rankedTracks = [];
        for (var a = 0; a < af.length; a++) {
            var afmt = af[a];
            if (!afmt || !afmt.mimeType || afmt.mimeType.indexOf('audio/') !== 0) continue;
            var tid = (afmt.audioTrack && afmt.audioTrack.id) ? String(afmt.audioTrack.id) : 'orig';
            var low = tid.toLowerCase();
            var rank = targets.length + 1;
            for (var t = 0; t < targets.length; t++) {
                var tl = targets[t].toLowerCase();
                if (low === tl || low.indexOf(tl.substring(0, 2)) === 0) {
                    rank = t;
                    break;
                }
            }
            rankedTracks.push({ id: tid, rank: rank, name: (afmt.audioTrack && afmt.audioTrack.displayName) || tid });
        }
        rankedTracks.sort(function (x, y) { return x.rank - y.rank; });
        return {
            url: best ? safeHttpUrl(best.url) : '',
            tracks: rankedTracks
        };
    }

    function resolveHybridCascade(ytId, lang, cb) {
        var uiLang = lang || getLampaLang();
        var clients = [
            { clientName: 'IOS', clientVersion: '20.10.4', deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.3.2.22D82', hl: uiLang },
            { clientName: 'ANDROID_VR', clientVersion: '1.60.19', deviceMake: 'Oculus', deviceModel: 'Quest 3', androidSdkVersion: 32, osName: 'Android', osVersion: '12', hl: uiLang },
            { clientName: 'WEB', clientVersion: '2.20250101.01.00', hl: uiLang }
        ];
        var ci = 0;
        var diagReason = '';

        function tryNext() {
            if (ci >= clients.length) {
                cb({ tier: 'iframe', url: '', reason: diagReason || 'overlay fallback', tracks: [] });
                return;
            }
            var clientCfg = clients[ci++];
            var body = {
                videoId: ytId,
                context: { client: clientCfg },
                contentCheckOk: true,
                racyCheckOk: true
            };
            postInnertubeJson(YT_PLAYER_URL, body, CASCADE_TIMEOUT_MS, function (err, json) {
                var sd = (!err && json) ? json.streamingData : null;
                if (sd) {
                    var picked = pickBestAudioUrl(sd, uiLang);
                    var hls = safeHttpUrl(sd.hlsManifestUrl || '');
                    if (hls && isAllowedHost(hls)) {
                        return cb({ tier: 'hls', url: hls, tracks: picked.tracks });
                    }
                    if (picked.url && isAllowedHost(picked.url)) {
                        return cb({ tier: 'mp4', url: picked.url, tracks: picked.tracks });
                    }
                }
                if (json && json.playabilityStatus && json.playabilityStatus.reason && !diagReason) {
                    diagReason = stripTags(json.playabilityStatus.reason);
                }
                tryNext();
            });
        }
        tryNext();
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
        if (yt_api_timer) { clearTimeout(yt_api_timer); yt_api_timer = null; }
        if (yt_api_poll) { clearInterval(yt_api_poll); yt_api_poll = null; }
        var cbs = yt_api_cbs.slice();
        yt_api_cbs = [];
        for (var i = 0; i < cbs.length; i++) {
            try { cbs[i](err || null); } catch (e) {}
        }
    }

    function onYtAic2ApiReady() {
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
        if (yt_api_state === 'ready') yt_api_state = 'idle';
        yt_api_cbs.push(cb);
        if (yt_api_state === 'loading') return;

        yt_api_state = 'loading';
        var prevReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = function () {
            if (typeof prevReady === 'function' && prevReady !== onYtAic2ApiReady) {
                try { prevReady(); } catch (e) {}
            }
            onYtAic2ApiReady();
        };

        yt_api_poll = setInterval(function () {
            if (window.YT && typeof window.YT.Player === 'function') onYtAic2ApiReady();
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

    function applyCaptions(player, lang, enabled, session) {
        var want = trimStr(String(lang || getLampaLang())).toLowerCase();
        if (!enabled) {
            if (session) {
                session.ccAvailable = null;
                session.ccVerifiedLang = '';
            }
            if (player) {
                try {
                    if (typeof player.setOption === 'function') player.setOption('captions', 'track', {});
                } catch (eo) {}
                try {
                    if (typeof player.unloadModule === 'function') player.unloadModule('captions');
                } catch (eu) {}
            }
            return;
        }
        if (!player) {
            if (session) {
                session.ccAvailable = null;
                session.ccVerifiedLang = '';
            }
            return;
        }
        try {
            if (typeof player.loadModule === 'function') player.loadModule('captions');
        } catch (el) {}

        var tracks = null;
        try {
            if (typeof player.getOption === 'function') tracks = player.getOption('captions', 'tracklist');
        } catch (eg) {
            tracks = null;
        }

        if (Object.prototype.toString.call(tracks) === '[object Array]') {
            var matchedCode = '';
            for (var i = 0; i < tracks.length; i++) {
                var trk = tracks[i];
                if (trk && trk.kind && String(trk.kind).toLowerCase() === 'descriptions') continue;
                var rawCode = (trk && (trk.languageCode || trk.language_code || trk.lang)) ? String(trk.languageCode || trk.language_code || trk.lang) : '';
                var lowCode = rawCode.toLowerCase();
                if (!lowCode) continue;
                if (lowCode === want || (want && lowCode.indexOf(want + '-') === 0)) {
                    matchedCode = rawCode;
                    break;
                }
            }
            if (matchedCode) {
                if (session) {
                    session.ccAvailable = true;
                    session.ccVerifiedLang = matchedCode;
                }
                try {
                    if (typeof player.setOption === 'function') player.setOption('captions', 'track', { languageCode: matchedCode });
                } catch (es) {}
            } else {
                if (session) {
                    session.ccAvailable = false;
                    session.ccVerifiedLang = '';
                }
                try {
                    if (typeof player.setOption === 'function') player.setOption('captions', 'track', {});
                } catch (ec) {}
                try {
                    if (typeof player.unloadModule === 'function') player.unloadModule('captions');
                } catch (eu2) {}
            }
        } else {
            if (session) {
                session.ccAvailable = null;
                session.ccVerifiedLang = '';
            }
            if (want) {
                try {
                    if (typeof player.setOption === 'function') player.setOption('captions', 'track', { languageCode: want });
                } catch (es2) {}
            }
        }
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
            if (window.Lampa && Lampa.Screensaver) {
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
                    if (window.Lampa && Lampa.Screensaver) {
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
                if (window.Lampa && Lampa.Screensaver) {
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

    function closeCleanYtOverlay(restoreController) {
        var session = active_yt_overlay;
        if (!session) return;
        active_yt_overlay = null;
        session.destroyed = true;
        releasePlaybackKeepAlive(session);

        if (session.prebufTimer) { clearInterval(session.prebufTimer); session.prebufTimer = null; }
        if (session.hudTimer) { clearTimeout(session.hudTimer); session.hudTimer = null; }
        if (session.progressTimer) { clearInterval(session.progressTimer); session.progressTimer = null; }
        if (session.resizeHandler) {
            try { window.removeEventListener('resize', session.resizeHandler); } catch (er) {}
            session.resizeHandler = null;
        }
        if (session.player) {
            try { if (typeof session.player.destroy === 'function') session.player.destroy(); } catch (ep) {}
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
            if (!isSafeKey(id) || seen[id]) continue;
            seen[id] = true;
            if (id === chosenId) chosenIdx = out.length;
            var poster = safeHttpUrl(item.img || item.poster || ('https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'));
            out.push({
                id: id,
                ytId: id,
                source: HISTORY_SOURCE,
                _yt_aicinema2: true,
                title: stripTags(item.title || item.name || MENU_TITLE) || MENU_TITLE,
                name: stripTags(item.title || item.name || MENU_TITLE) || MENU_TITLE,
                channel: String(item.channel || ''),
                isMusic: !!item.isMusic,
                img: poster,
                poster: safeHttpUrl(item.poster || poster),
                background: safeHttpUrl(item.background || poster)
            });
        }
        if (chosenIdx === -1) {
            var cposter = safeHttpUrl(video.img || video.poster || ('https://i.ytimg.com/vi/' + chosenId + '/hqdefault.jpg'));
            out.unshift({
                id: chosenId,
                ytId: chosenId,
                source: HISTORY_SOURCE,
                _yt_aicinema2: true,
                title: stripTags(video.title || video.name || MENU_TITLE) || MENU_TITLE,
                name: stripTags(video.title || video.name || MENU_TITLE) || MENU_TITLE,
                channel: String(video.channel || ''),
                isMusic: !!video.isMusic,
                img: cposter,
                poster: safeHttpUrl(video.poster || cposter),
                background: safeHttpUrl(video.background || cposter)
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

    function openCleanYtPlayer(video, list, opts) {
        if (!video || !video.ytId || !YT_ID_RE.test(video.ytId)) return;
        saveRecentCard(video);

        var prevCtrl = active_yt_overlay ? active_yt_overlay.prevController : getCurrentControllerName();
        closeCleanYtOverlay(false);

        var plInfo = normalizeCleanPlaylist(video, list);
        var uiLang = (opts && opts.lang) ? String(opts.lang) : getLampaLang();
        var subCfg = resolveSubtitleConfig(video, uiLang);
        var prebufSec = getSettingPrebuf();
        var seq = ++yt_overlay_seq;
        var elId = 'yt-aic2-yt-player-' + seq;
        var title = stripTags(video.title || video.name || MENU_TITLE) || MENU_TITLE;

        var overlay = document.createElement('div');
        overlay.className = 'yt-aic2-yt-overlay';

        var frame = document.createElement('div');
        frame.className = 'yt-aic2-yt-frame';

        var mount = document.createElement('div');
        mount.id = elId;
        frame.appendChild(mount);
        overlay.appendChild(frame);

        var statusEl = document.createElement('div');
        statusEl.className = 'yt-aic2-yt-status';
        statusEl.textContent = tr('yt_aic2_loading', 'Загрузка плеера...');
        overlay.appendChild(statusEl);

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'yt-aic2-yt-close';
        closeBtn.setAttribute('aria-label', tr('yt_aic2_close', 'Закрыть'));
        closeBtn.textContent = '✕';
        overlay.appendChild(closeBtn);

        var centerBtn = document.createElement('button');
        centerBtn.type = 'button';
        centerBtn.className = 'yt-aic2-yt-center-btn';
        centerBtn.setAttribute('aria-label', 'Play / Pause');
        centerBtn.textContent = '▶';
        overlay.appendChild(centerBtn);

        var hudEl = document.createElement('div');
        hudEl.className = 'yt-aic2-yt-hud';

        var hudTitle = document.createElement('div');
        hudTitle.className = 'yt-aic2-yt-hud__title';
        hudTitle.textContent = title;
        hudEl.appendChild(hudTitle);

        var hudMeta = document.createElement('div');
        hudMeta.className = 'yt-aic2-yt-hud__meta';
        var metaLeft = document.createElement('span');
        metaLeft.textContent = '00:00 / 00:00';
        var metaRight = document.createElement('span');
        hudMeta.appendChild(metaLeft);
        hudMeta.appendChild(metaRight);
        hudEl.appendChild(hudMeta);

        var hudBarHit = document.createElement('div');
        hudBarHit.className = 'yt-aic2-yt-hud__bar-hit';
        var hudBar = document.createElement('div');
        hudBar.className = 'yt-aic2-yt-hud__bar';
        var hudBuf = document.createElement('div');
        hudBuf.className = 'yt-aic2-yt-hud__buf';
        var hudPos = document.createElement('div');
        hudPos.className = 'yt-aic2-yt-hud__pos';
        hudBar.appendChild(hudBuf);
        hudBar.appendChild(hudPos);
        hudBarHit.appendChild(hudBar);
        hudEl.appendChild(hudBarHit);

        var controlsRow = document.createElement('div');
        controlsRow.className = 'yt-aic2-yt-hud__controls';

        var rewBtn = document.createElement('button');
        rewBtn.type = 'button';
        rewBtn.className = 'yt-aic2-yt-ctrl-btn yt-aic2-yt-ctrl-btn--rew';
        rewBtn.textContent = tr('yt_aic2_rewind_15', '⏪ -15с');
        controlsRow.appendChild(rewBtn);

        var playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'yt-aic2-yt-ctrl-btn yt-aic2-yt-ctrl-btn--play';
        playBtn.textContent = '▶';
        controlsRow.appendChild(playBtn);

        var fwdBtn = document.createElement('button');
        fwdBtn.type = 'button';
        fwdBtn.className = 'yt-aic2-yt-ctrl-btn yt-aic2-yt-ctrl-btn--fwd';
        fwdBtn.textContent = tr('yt_aic2_forward_15', '+15с ⏩');
        controlsRow.appendChild(fwdBtn);

        var ccBtn = document.createElement('button');
        ccBtn.type = 'button';
        ccBtn.className = 'yt-aic2-yt-ctrl-btn yt-aic2-yt-ctrl-btn--cc' + (subCfg.enable ? ' is-active' : '');
        ccBtn.textContent = 'CC';
        controlsRow.appendChild(ccBtn);

        var stopBtn = document.createElement('button');
        stopBtn.type = 'button';
        stopBtn.className = 'yt-aic2-yt-ctrl-btn yt-aic2-yt-ctrl-btn--stop';
        stopBtn.textContent = '■ ' + tr('yt_aic2_stop', 'Стоп');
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
            ccLang: subCfg.lang || uiLang,
            ccEnabled: !!subCfg.enable,
            ccAvailable: null,
            ccVerifiedLang: '',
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
                statusEl.className = 'yt-aic2-yt-status is-hidden';
                statusEl.textContent = '';
            } else {
                statusEl.className = 'yt-aic2-yt-status';
                statusEl.textContent = text;
            }
        }

        function updateBadgeText() {
            var parts = [];
            if (session.state === 2 && !session.prebufRunning) parts.push(tr('yt_aic2_paused', 'Пауза'));
            if (!session.ccEnabled) {
                parts.push(tr('yt_aic2_cc_off', 'CC: выкл'));
            } else if (session.ccAvailable === true && session.ccVerifiedLang) {
                parts.push('CC: ' + String(session.ccVerifiedLang).toUpperCase());
            } else if (session.ccAvailable === false) {
                parts.push(tr('yt_aic2_cc_unavail', 'CC: —'));
            } else {
                parts.push(tr('yt_aic2_cc_neutral', 'CC'));
            }
            if (session.playlist.length > 1) parts.push((session.index + 1) + '/' + session.playlist.length);
            metaRight.textContent = parts.join('  ·  ');
        }

        function syncControlsVisibility() {
            var pausedVisible = (session.state === 2 && !session.prebufRunning);
            var showChrome = session.hudVisible || pausedVisible;
            var showCenter = showChrome && !session.prebufRunning;
            hudEl.className = showChrome ? 'yt-aic2-yt-hud' : 'yt-aic2-yt-hud is-hidden';
            closeBtn.className = showChrome ? 'yt-aic2-yt-close' : 'yt-aic2-yt-close is-hidden';
            centerBtn.className = showCenter ? 'yt-aic2-yt-center-btn' : 'yt-aic2-yt-center-btn is-hidden';
        }

        function updateControlsState() {
            var icon = session.state === 1 ? '❚❚' : '▶';
            centerBtn.textContent = icon;
            playBtn.textContent = icon;
            var ccCls = 'yt-aic2-yt-ctrl-btn yt-aic2-yt-ctrl-btn--cc';
            var ccLabel = tr('yt_aic2_cc_neutral', 'CC');
            if (session.ccAvailable === false) {
                ccCls += ' is-unavailable';
                ccLabel = tr('yt_aic2_cc_unavail', 'CC: —');
            } else if (session.ccEnabled && session.ccAvailable === true && session.ccVerifiedLang) {
                ccCls += ' is-active';
                ccLabel = 'CC: ' + String(session.ccVerifiedLang).toUpperCase();
            } else if (session.ccEnabled) {
                ccCls += ' is-active';
                ccLabel = tr('yt_aic2_cc_neutral', 'CC');
            }
            ccBtn.className = ccCls;
            ccBtn.textContent = ccLabel;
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
            if (session.hudTimer) { clearTimeout(session.hudTimer); session.hudTimer = null; }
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
                if (session.player && typeof session.player.pauseVideo === 'function') session.player.pauseVideo();
            } catch (e) {}

            var startTs = Date.now();
            setStatus(tr('yt_aic2_buffering', 'Буферизация...') + ' 0.0 / ' + session.prebufSec + ' ' + tr('yt_aic2_sec', 'сек'));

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
                setStatus(tr('yt_aic2_buffering', 'Буферизация...') + ' ' + shown.toFixed(1) + ' / ' + session.prebufSec + ' ' + tr('yt_aic2_sec', 'сек'));

                if (ahead >= session.prebufSec || elapsed >= 6000 || (dur === 0 && elapsed >= 1000)) {
                    clearInterval(session.prebufTimer);
                    session.prebufTimer = null;
                    session.prebufRunning = false;
                    session.prebufDone = true;
                    setStatus('');
                    try {
                        if (session.player && typeof session.player.playVideo === 'function') session.player.playVideo();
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
                Lampa.Noty.show(reasonText || tr('yt_aic2_yt_fallback', 'Оверлей YouTube недоступен — системный плеер'));
            }
            playYoutubeNative(fv, fl);
        }

        function togglePlayPause() {
            if (!session.player || session.destroyed || session.prebufRunning) return;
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
                if (typeof session.player.seekTo === 'function') session.player.seekTo(next, true);
            } catch (e) {}
            showHud(true);
        }

        function registerController() {
            if (!window.Lampa || !Lampa.Controller) return;
            try {
                Lampa.Controller.add('yt_aicinema2_player', {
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
                        applyCaptions(session.player, session.ccLang, session.ccEnabled, session);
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
                Lampa.Controller.toggle('yt_aicinema2_player');
            } catch (e) {}
        }

        bindTap(closeBtn, function () { closeCleanYtOverlay(true); });
        bindTap(centerBtn, function () { togglePlayPause(); });
        bindTap(rewBtn, function () { seekDelta(-15); });
        bindTap(playBtn, function () { togglePlayPause(); });
        bindTap(fwdBtn, function () { seekDelta(15); });
        bindTap(ccBtn, function () {
            session.ccEnabled = !session.ccEnabled;
            applyCaptions(session.player, session.ccLang, session.ccEnabled, session);
            showHud(true);
        });
        bindTap(stopBtn, function () { closeCleanYtOverlay(true); });
        bindTap(hudBarHit, function (e) {
            if (!session.player || session.destroyed) return;
            var dur = safeCallPlayerNum(session.player, 'getDuration');
            if (!(dur > 0)) return;
            var rect = null;
            try { if (typeof hudBarHit.getBoundingClientRect === 'function') rect = hudBarHit.getBoundingClientRect(); } catch (er) {}
            if (!rect || !(rect.width > 0)) return;
            var clientX = 0;
            if (e && e.changedTouches && e.changedTouches[0] && typeof e.changedTouches[0].clientX === 'number') {
                clientX = e.changedTouches[0].clientX;
            } else if (e && typeof e.clientX === 'number') {
                clientX = e.clientX;
            }
            var ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
            try { if (typeof session.player.seekTo === 'function') session.player.seekTo(ratio * dur, true); } catch (es) {}
            showHud(true);
        });

        var lastOverlayTouchTs = 0;
        function handleBackdropTap(e) {
            if (session.destroyed) return;
            if (e && e.target && e.target !== overlay) return;
            if (!session.hudVisible) showHud(session.state === 1);
            else togglePlayPause();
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
        session.resizeHandler = function () { if (!session.destroyed) applyCrop(); };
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
                fallbackToNative(tr('yt_aic2_yt_fallback', 'Оверлей YouTube недоступен — системный плеер'));
                return;
            }

            var vars = {
                autoplay: 1,
                controls: 0,
                hl: uiLang,
                cc_load_policy: subCfg.ccLoadPolicy,
                rel: 0,
                modestbranding: 1,
                playsinline: 1,
                enablejsapi: 1,
                iv_load_policy: 3,
                disablekb: 1
            };
            if (subCfg.ccLangPref) vars.cc_lang_pref = subCfg.ccLangPref;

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
                            applyCaptions(session.player, session.ccLang, !!session.ccEnabled, session);
                            updateHud();
                            showHud(true);
                            if (session.prebufSec === 0) setStatus('');
                            try { session.player.playVideo(); } catch (ep) {}
                        },
                        onApiChange: function () {
                            if (session.destroyed) return;
                            applyCaptions(session.player, session.ccLang, !!session.ccEnabled, session);
                            updateHud();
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
                                    openCleanYtPlayer(session.playlist[session.index + 1], session.playlist, opts);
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
                            fallbackToNative(tr('yt_aic2_yt_fallback', 'Оверлей YouTube недоступен — системный плеер') + (code !== '' ? ' (' + code + ')' : ''));
                        }
                    }
                });
            } catch (ec) {
                fallbackToNative(tr('yt_aic2_yt_fallback', 'Оверлей YouTube недоступен — системный плеер'));
            }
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
        var srv = isValidHttpUrl(server).replace(/\/+$/, '');
        if (!srv) return playDirect(video, lang, list);
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 4000;
        saveRecentCard(video);

        var uiLang = lang || getLampaLang();
        var subCfg = resolveSubtitleConfig(video, uiLang);
        var id = String(video.ytId);
        var title = stripTags(video.title || video.name || MENU_TITLE) || MENU_TITLE;
        var playUrl = srv + '/play?id=' + encodeURIComponent(id) +
            '&max_h=1080&lang=' + encodeURIComponent(uiLang) + '&codec=h264';

        var subsList = [];
        if (subCfg.enable && subCfg.lang) {
            subsList.push({
                index: 0,
                label: subCfg.lang.toUpperCase() + ' (YT-DLP)',
                lang: subCfg.lang,
                url: srv + '/subtitles?id=' + encodeURIComponent(id) + '&lang=' + encodeURIComponent(subCfg.lang)
            });
            if (subCfg.lang !== 'en') {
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
                timeline: { hash: 'yt_aicinema2_' + id, title: title }
            };
            try {
                if (window.Lampa && Lampa.Player && typeof Lampa.Player.play === 'function') {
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
                    Lampa.Player.play(playItem);
                    return;
                }
                throw new Error('Lampa.Player.play unavailable');
            } catch (ep) {
                play_lock_until = 0;
                playDirect(video, uiLang, list);
            }
        }

        if (isTvOrAndroid()) {
            probeYtDlpHealth(srv, function (healthy) {
                if (!healthy) {
                    play_lock_until = 0;
                    if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                        Lampa.Noty.show(tr('yt_aic2_ytdlp_offline', 'Сервер yt-dlp недоступен — пробуем резервный запуск'));
                    }
                    playDirect(video, uiLang, list);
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
        var title = stripTags(v.title || v.name || MENU_TITLE) || MENU_TITLE;
        return {
            title: title,
            subtitle: MENU_TITLE + ' · YouTube',
            id: id,
            youtube: true,
            url: 'https://www.youtube.com/watch?v=' + id,
            thumbnail: 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg',
            timeline: { hash: 'yt_aicinema2_' + id, title: title }
        };
    }

    function openWatchPage(video, langOverride) {
        if (!video || !video.ytId || !window.Lampa || !Lampa.Activity || !Lampa.Activity.push) return;
        saveRecentCard(video);
        Lampa.Activity.push({
            component: 'yt_aicinema2_watch',
            title: video.title || MENU_TITLE,
            video: video,
            ytId: video.ytId,
            langOverride: langOverride || getLampaLang(),
            url: '',
            page: 1
        });
    }

    function playYoutubeNative(video, list) {
        if (!video || !video.ytId || !YT_ID_RE.test(video.ytId)) return;
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 2000;
        saveRecentCard(video);

        var chosen = buildYoutubePlayItem(video);
        if (!chosen) { play_lock_until = 0; return; }

        var playlist = [];
        var seen = {};
        var hasChosen = false;
        var src = (list && list.length) ? list : [video];
        for (var i = 0; i < src.length && playlist.length < 50; i++) {
            var item = buildYoutubePlayItem(src[i]);
            if (!item || !isSafeKey(item.id) || seen[item.id]) continue;
            seen[item.id] = true;
            if (item.id === chosen.id) hasChosen = true;
            playlist.push(item);
        }
        if (!hasChosen) {
            if (playlist.length >= 50) playlist.pop();
            var clone = buildYoutubePlayItem(video);
            if (clone) playlist.unshift(clone);
        }
        chosen.playlist = playlist;

        try {
            if (window.Lampa && Lampa.Player && typeof Lampa.Player.play === 'function') {
                Lampa.Player.play(chosen);
                if (typeof Lampa.Player.playlist === 'function') Lampa.Player.playlist(playlist);
                return;
            }
            throw new Error('Lampa.Player.play unavailable');
        } catch (e) {
            play_lock_until = 0;
            var activeComp = '';
            try {
                if (window.Lampa && Lampa.Activity && Lampa.Activity.active) {
                    activeComp = (Lampa.Activity.active() || {}).component || '';
                }
            } catch (ea) {}
            if (activeComp !== 'yt_aicinema2_watch') openWatchPage(video);
        }
    }

    function tryAndroidOpenYoutube(ytId) {
        if (!ytId || !YT_ID_RE.test(ytId) || !isAndroidPlatform()) return false;
        var launch = String(storageGet('player_launch_trailers', '') || '').toLowerCase();
        if (launch === 'youtube' && window.Android && typeof window.Android.openYoutube === 'function') {
            try { window.Android.openYoutube(ytId); return true; } catch (e) {}
        }
        return false;
    }

    function playDirect(video, langOverride, list) {
        if (!video || !video.ytId || !YT_ID_RE.test(video.ytId)) return;
        if (Date.now() < play_lock_until) return;
        play_lock_until = Date.now() + 4000;
        saveRecentCard(video);

        var uiLang = langOverride || getLampaLang();
        resolveHybridCascade(video.ytId, uiLang, function (res) {
            if (res && res.url && window.Lampa && Lampa.Player && Lampa.Player.play) {
                Lampa.Player.play({
                    url: res.url,
                    title: video.title || MENU_TITLE,
                    subtitles: [],
                    timeline: { hash: 'yt_aicinema2_' + video.ytId, title: video.title || MENU_TITLE }
                });
                return;
            }
            play_lock_until = 0;
            if (tryAndroidOpenYoutube(video.ytId)) return;
            openCleanYtPlayer(video, list, { lang: uiLang });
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

    function findShelfById(id) {
        for (var i = 0; i < SHELVES.length; i++) {
            if (SHELVES[i].id === id) return SHELVES[i];
        }
        return null;
    }

    function pushSection(mode, extra, title) {
        if (!window.Lampa || !Lampa.Activity || !Lampa.Activity.push) return;
        Lampa.Activity.push({
            component: 'yt_aicinema2_section',
            title: title || MENU_TITLE,
            yt_aic2_mode: mode || 'shelf',
            yt_aic2_slug: (extra && extra.slug) || '',
            yt_aic2_query: (extra && extra.query) || '',
            yt_aic2_is_music: !!(extra && extra.isMusic),
            url: '',
            page: 1
        });
    }

    function startSearch() {
        if (!window.Lampa || !Lampa.Input) return;
        Lampa.Input.edit({
            title: tr('yt_aic2_search', 'Поиск') + ' ' + MENU_TITLE,
            value: '',
            free: true,
            nosave: true
        }, function (value) {
            value = trimStr(value);
            if (!value) return;
            Lampa.Activity.push({
                component: 'yt_aicinema2_search',
                title: tr('yt_aic2_search', 'Поиск') + ': ' + value,
                query: value,
                url: '',
                page: 1
            });
        });
    }

    function openCatalog() {
        Lampa.Activity.push({
            component: 'yt_aicinema2_main',
            title: tr('yt_aic2_title', MENU_TITLE),
            url: '',
            page: 1
        });
    }

    function domOf(html) {
        if (!html) return null;
        if (html.nodeType) return html;
        if (html[0] && html[0].nodeType) return html[0];
        return null;
    }

    function addElClass(el, cls) {
        if (el && el.classList && cls) el.classList.add(cls);
    }

    var CardView = {
        onCreate: function () {
            var root = domOf(this.html);
            if (!root) return;
            addElClass(root, 'card--yt-aic2');
            var data = this.data;
            var view = root.querySelector('.card__view');
            if (!view || !data) return;

            if (data.lengthText) {
                var bd = document.createElement('div');
                bd.className = 'card__ytAic2-badge card__ytAic2-badge--dur';
                bd.textContent = data.lengthText;
                view.appendChild(bd);
            }
            if (data.isWl) {
                var bw = document.createElement('div');
                bw.className = 'card__ytAic2-badge card__ytAic2-badge--wl';
                bw.textContent = tr('yt_aic2_wl_badge', 'WL');
                view.appendChild(bw);
            }
            if (data.isHd) {
                var bh = document.createElement('div');
                bh.className = 'card__ytAic2-badge card__ytAic2-badge--hd';
                bh.textContent = 'HD';
                view.appendChild(bh);
            }
            if (data.channel) {
                var bc = document.createElement('div');
                bc.className = 'card__ytAic2-badge';
                bc.textContent = String(data.channel).substring(0, 22);
                view.appendChild(bc);
            }
            var descTxt = cleanDescText(data.desc || '', 140);
            if (!descTxt && data.channel) {
                descTxt = cleanDescText(data.channel + (data.lengthText ? (' · ' + data.lengthText) : ''), 140);
            }
            if (descTxt) {
                var descEl = document.createElement('div');
                descEl.className = 'card__ytAic2-desc';
                descEl.textContent = descTxt;
                root.appendChild(descEl);
            }
        }
    };

    function setupCard(card, video, list) {
        if (video.is_search) {
            card.use({
                onCreate: function () {
                    var root = domOf(this.html);
                    if (!root) return;
                    addElClass(root, 'card--yt-aic2');
                    addElClass(root, 'card--yt-aic2-tile');
                    addElClass(root, 'card--yt-aic2-search');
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
                    addElClass(root, 'card--yt-aic2');
                    addElClass(root, 'card--yt-aic2-tile');
                    var view = root.querySelector('.card__view');
                    if (view) {
                        var lbl = document.createElement('div');
                        lbl.className = 'card__ytAic2-tile-lbl';
                        lbl.textContent = video.title || '';
                        if (video.subtitle) {
                            var sub = document.createElement('span');
                            sub.className = 'card__ytAic2-tile-sub';
                            sub.textContent = video.subtitle;
                            lbl.appendChild(sub);
                        }
                        view.appendChild(lbl);
                    }
                },
                onEnter: function () {
                    if (video.yt_aic2_mode === 'search') {
                        startSearch();
                    } else if (video.yt_aic2_mode === 'creator_query') {
                        pushSection('query', { query: video.yt_aic2_query, isMusic: !!video.yt_aic2_is_music }, video.title);
                    } else if (video.yt_aic2_mode === 'shelf') {
                        pushSection('shelf', { slug: video.yt_aic2_slug }, video.title);
                    } else if (video.yt_aic2_mode) {
                        pushSection(video.yt_aic2_mode, { slug: video.yt_aic2_slug || '' }, video.title);
                    }
                }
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
                if (data && data.more) {
                    pushSection(data.more.mode || 'shelf', { slug: data.more.slug || '' }, data.title);
                }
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
        var mods = getCardModules();
        var destroyed = false;

        function navRow() {
            return {
                title: tr('yt_aic2_title', MENU_TITLE),
                results: [
                    { id: 'yt_aic2_nav_search', is_search: true, is_tile: true, yt_aic2_mode: 'search', title: tr('yt_aic2_search', 'Поиск'), name: tr('yt_aic2_search', 'Поиск'), params: { module: mods } }
                ],
                params: { items: { mapping: 'line' } }
            };
        }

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
                    fetchShelfCards(def, function (err, cards) {
                        if (!err && cards && cards.length) {
                            for (var c = 0; c < cards.length; c++) cards[c].params = { module: mods };
                            lines[idx] = {
                                title: tr(def.titleKey, def.fallback),
                                results: cards.slice(0, CARDS_PER_PAGE),
                                total_pages: 2,
                                more: { mode: 'shelf', slug: def.id }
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
                queue = SHELVES.slice();
                var initial = queue.splice(0, 3);
                loadBatch(initial, function (lines) {
                    if (destroyed) return;
                    var out = [navRow()];
                    var recent = getRecentList();
                    if (recent.length) {
                        for (var r = 0; r < recent.length; r++) recent[r].params = { module: mods };
                        out.push({
                            title: tr('yt_aic2_recent', 'Недавно просмотренное'),
                            results: recent.slice(0, RECENT_LIMIT),
                            total_pages: 1,
                            more: { mode: 'recent', slug: 'recent' }
                        });
                    }
                    if (lines && lines.length) out = out.concat(lines);
                    self.build(out);
                });
            },
            onDestroy: function () {
                destroyed = true;
            },
            onNext: function (resolve, reject) {
                if (destroyed || !queue.length) return reject();
                var nextDefs = queue.splice(0, SHELF_BATCH_SIZE);
                loadBatch(nextDefs, function (lines) {
                    if (destroyed) return reject();
                    if (lines.length) resolve(lines);
                    else if (queue.length) {
                        var retryDefs = queue.splice(0, SHELF_BATCH_SIZE);
                        loadBatch(retryDefs, function (lines2) {
                            if (destroyed) return reject();
                            if (lines2.length) resolve(lines2);
                            else reject();
                        });
                    } else reject();
                });
            },
            onInstance: setupLine
        });
        return comp;
    }

    function bindCategoryScroll(comp, loadFn, state, getList) {
        var pendingNext = null;
        function flushLoaded(instance) {
            if (!instance) return;
            instance.limit_view = CARDS_PER_PAGE;
            if (typeof instance.emit === 'function') {
                while (instance.loaded && instance.loaded.length) instance.emit('pushLoaded');
            }
        }
        function syncPageHeader(instance) {
            if (!instance) return;
            var loadedPage = Math.max(1, state.currentPage - 1);
            instance.total_pages = state.hasMore ? 1000 : loadedPage;
            if (instance.object) instance.object.page = loadedPage;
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
                self.limit_view = CARDS_PER_PAGE;
                loadFn(function (data) {
                    self.limit_view = CARDS_PER_PAGE; self.build(data); flushLoaded(self); syncPageHeader(self);
                }, function () { self.empty(); });
            },
            onNext: function (resolve, reject) {
                var self = this;
                self.limit_view = CARDS_PER_PAGE;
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
        var mode = (object && object.yt_aic2_mode) || 'shelf';
        var slug = (object && object.yt_aic2_slug) || '';
        var query = (object && object.yt_aic2_query) || '';
        var isMusic = !!(object && object.yt_aic2_is_music);
        var mods = getCardModules();
        var allCards = null;
        var playlistCards = [];
        var stream = null;
        var state = { currentPage: 1, hasMore: true, loading: false };

        function compactStreamSeen(s) {
            if (!s || s.seenCount <= 6000) return;
            var keys = [];
            for (var k in s.seenIds) {
                if (isSafeKey(k) && Object.prototype.hasOwnProperty.call(s.seenIds, k)) keys.push(k);
            }
            var keepFrom = Math.floor(keys.length / 2);
            var nextSeen = {};
            var count = 0;
            for (var i = keepFrom; i < keys.length; i++) {
                nextSeen[keys[i]] = true;
                count++;
            }
            s.seenIds = nextSeen;
            s.seenTitles = {};
            s.seenCount = count;
        }

        function pushUniqueToStream(s, cards) {
            var added = 0;
            if (!s || !cards || !cards.length) return 0;
            for (var i = 0; i < cards.length; i++) {
                var c = cards[i];
                if (!c || !c.ytId || !isSafeKey(c.ytId)) continue;
                var nt = normalizeTitle(c.title || c.name || '');
                if (s.seenIds[c.ytId]) continue;
                if (nt && isSafeKey(nt) && s.seenTitles[nt]) continue;
                s.seenIds[c.ytId] = true;
                s.seenCount++;
                if (nt && isSafeKey(nt)) s.seenTitles[nt] = true;
                if (c._raw) delete c._raw;
                s.buffer.push(c);
                playlistCards.push(c);
                if (playlistCards.length > 200) playlistCards.shift();
                added++;
            }
            compactStreamSeen(s);
            return added;
        }

        function ensureStream() {
            if (stream) return stream;
            var shelfDef = mode === 'query'
                ? { id: 'search', isMusic: isMusic, queries: [trimStr(query)] }
                : (findShelfById(slug) || SHELVES[0]);
            var baseQ = shelfDef.queries || [];
            stream = {
                shelfDef: shelfDef,
                queries: expandSectionQueries(baseQ, !!shelfDef.isMusic),
                qIdx: 0,
                continuation: '',
                webPage: 1,
                buffer: [],
                seenIds: {},
                seenTitles: {},
                seenCount: 0,
                emptyStreak: 0,
                exhausted: false,
                seededCache: false
            };
            if (mode === 'shelf') {
                var cKey = (shelfDef.id || 'q') + '_' + getSettingFilterMode() + '_' + getLampaLang();
                var cached = getCachedShelf(cKey);
                if (cached && cached.length) {
                    pushUniqueToStream(stream, cached.slice());
                    stream.seededCache = true;
                    stream.qIdx = Math.min(2, stream.queries.length);
                }
            }
            if (!stream.queries.length || stream.qIdx >= stream.queries.length) {
                stream.exhausted = true;
            }
            return stream;
        }

        function buildTilesForMode() {
            var out = [];
            var i;
            if (mode === 'creators') {
                for (i = 0; i < WL_STUDIOS.length; i++) {
                    var st = WL_STUDIOS[i];
                    out.push({
                        id: 'yt_aic2_st_' + i,
                        is_tile: true,
                        yt_aic2_mode: 'creator_query',
                        yt_aic2_query: st.query,
                        title: st.name,
                        name: st.name,
                        subtitle: st.handle,
                        params: { module: mods }
                    });
                }
                return out;
            }
            if (mode === 'festivals') {
                for (i = 0; i < WL_FESTIVALS.length; i++) {
                    var f = WL_FESTIVALS[i];
                    out.push({
                        id: 'yt_aic2_fest_' + i,
                        is_tile: true,
                        yt_aic2_mode: 'creator_query',
                        yt_aic2_query: f.query,
                        title: f.name,
                        name: f.name,
                        params: { module: mods }
                    });
                }
                return out;
            }
            if (mode === 'genres_index') {
                for (i = 0; i < SHELVES.length; i++) {
                    var s = SHELVES[i];
                    out.push({
                        id: 'yt_aic2_gi_' + s.id,
                        is_tile: true,
                        yt_aic2_mode: 'shelf',
                        yt_aic2_slug: s.id,
                        title: tr(s.titleKey, s.fallback),
                        name: tr(s.titleKey, s.fallback),
                        params: { module: mods }
                    });
                }
                return out;
            }
            if (mode === 'music_index') {
                for (i = 0; i < SHELVES.length; i++) {
                    var ms = SHELVES[i];
                    if (!ms.musicCategory) continue;
                    out.push({
                        id: 'yt_aic2_mi_' + ms.id,
                        is_tile: true,
                        yt_aic2_mode: 'shelf',
                        yt_aic2_slug: ms.id,
                        title: tr(ms.titleKey, ms.fallback),
                        name: tr(ms.titleKey, ms.fallback),
                        params: { module: mods }
                    });
                }
                return out;
            }
            return null;
        }

        function loadChunk(done, fail) {
            if (state.loading || !state.hasMore) return fail();
            state.loading = true;
            var pageToLoad = state.currentPage;
            var pause = pageToLoad > 1 ? (SCROLL_PAUSE_MS + Math.floor(Math.random() * 150)) : 0;

            function slicePage() {
                var start = (pageToLoad - 1) * CARDS_PER_PAGE;
                var chunk = allCards.slice(start, start + CARDS_PER_PAGE);
                state.loading = false;
                if (!chunk.length) { state.hasMore = false; return fail(); }
                for (var c = 0; c < chunk.length; c++) chunk[c].params = { module: mods };
                state.currentPage = pageToLoad + 1;
                state.hasMore = (start + CARDS_PER_PAGE) < allCards.length;
                done({ results: chunk, total_pages: state.hasMore ? 1000 : pageToLoad });
            }

            setTimeout(function () {
                if (allCards) return slicePage();
                var tiles = buildTilesForMode();
                if (tiles) {
                    allCards = tiles;
                    return slicePage();
                }
                if (mode === 'recent') {
                    allCards = getRecentList();
                    return allCards.length ? slicePage() : (state.loading = false, state.hasMore = false, fail());
                }

                var s = ensureStream();
                var guard = 0;

                function emitBuffered() {
                    var chunk = s.buffer.splice(0, CARDS_PER_PAGE);
                    state.loading = false;
                    if (!chunk.length) {
                        state.hasMore = false;
                        return fail();
                    }
                    for (var c = 0; c < chunk.length; c++) chunk[c].params = { module: mods };
                    state.currentPage = pageToLoad + 1;
                    state.hasMore = s.buffer.length > 0 || !s.exhausted;
                    done({ results: chunk, total_pages: state.hasMore ? 1000 : pageToLoad });
                }

                function step() {
                    if (s.buffer.length >= CARDS_PER_PAGE || s.exhausted || guard >= 10) {
                        return emitBuffered();
                    }
                    if (s.qIdx >= s.queries.length) {
                        s.exhausted = true;
                        return emitBuffered();
                    }
                    guard++;
                    var curQ = s.queries[s.qIdx];
                    var tvMode = isTvOrAndroid();
                    var tokenOrPage = tvMode ? s.continuation : s.webPage;
                    ytSearchPage(curQ, tokenOrPage, function (err, res) {
                        var added = 0;
                        if (!err && res && res.items && res.items.length) {
                            var filtered = filterAndScoreShelf(res.items, s.shelfDef, {
                                mode: getSettingFilterMode(),
                                isMusic: !!s.shelfDef.isMusic
                            });
                            added = pushUniqueToStream(s, filtered);
                        }
                        if (added > 0) s.emptyStreak = 0;
                        else s.emptyStreak++;

                        if (tvMode) {
                            if (!err && res && res.continuation) {
                                s.continuation = res.continuation;
                            } else {
                                s.qIdx++;
                                s.continuation = '';
                            }
                        } else {
                            if (!err && res && res.items && res.items.length >= 5 && s.webPage < 8) {
                                s.webPage++;
                            } else {
                                s.qIdx++;
                                s.webPage = 1;
                            }
                        }

                        if (s.qIdx >= s.queries.length || s.emptyStreak >= 6) {
                            s.exhausted = true;
                        }
                        step();
                    });
                }

                step();
            }, pause);
        }

        bindCategoryScroll(comp, loadChunk, state, function () { return allCards || playlistCards; });
        return comp;
    }

    function SearchPage(object) {
        var comp = Lampa.Maker.make('Category', object);
        var lastCards = [];
        var mods = getCardModules();
        comp.use({
            onCreate: function () {
                var self = this;
                fetchSearchQuery(object.query, false, function (err, cards) {
                    lastCards = cards || [];
                    for (var i = 0; i < lastCards.length; i++) lastCards[i].params = { module: mods };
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
        this.html.className = 'yt-aic2-watch';
        this.iframe = null;
        this.object = object;
        this.curLang = (object && object.langOverride) || getLampaLang();
    }

    WatchPage.prototype.create = function () {
        var inner = document.createElement('div');
        inner.className = 'yt-aic2-watch__inner';

        var bar = document.createElement('div');
        bar.className = 'yt-aic2-watch__bar';

        var backBtn = document.createElement('div');
        backBtn.className = 'yt-aic2-watch__btn selector';
        backBtn.textContent = tr('yt_aic2_back', 'Назад');
        backBtn.addEventListener('click', function () { Lampa.Activity.backward(); });
        bar.appendChild(backBtn);
        inner.appendChild(bar);

        var playerBox = document.createElement('div');
        playerBox.className = 'yt-aic2-watch__player';
        var iframe = document.createElement('iframe');
        iframe.setAttribute('allowfullscreen', 'true');
        iframe.setAttribute('allow', 'autoplay; fullscreen; encrypted-media; picture-in-picture');
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        try { iframe.referrerPolicy = 'strict-origin-when-cross-origin'; } catch (e) {}

        var video = this.object.video || { ytId: this.object.ytId };
        var subCfg = resolveSubtitleConfig(video, this.curLang);
        var embedUrl = 'https://www.youtube.com/embed/' + encodeURIComponent(String(this.object.ytId || '')) +
            '?autoplay=1&rel=0&controls=1&fs=1&enablejsapi=1&hl=' + encodeURIComponent(this.curLang) +
            '&cc_load_policy=' + subCfg.ccLoadPolicy +
            (subCfg.ccLangPref ? ('&cc_lang_pref=' + encodeURIComponent(subCfg.ccLangPref)) : '');
        iframe.src = safeHttpUrl(embedUrl) && isAllowedHost(embedUrl) ? embedUrl : 'about:blank';
        this.iframe = iframe;
        playerBox.appendChild(iframe);
        inner.appendChild(playerBox);

        var titleEl = document.createElement('div');
        titleEl.className = 'yt-aic2-watch__title';
        titleEl.textContent = (this.object.video && this.object.video.title) || this.object.title || '';
        inner.appendChild(titleEl);

        var metaText = (this.object.video && this.object.video.channel) ? this.object.video.channel : '';
        if (metaText) {
            var metaEl = document.createElement('div');
            metaEl.className = 'yt-aic2-watch__meta';
            metaEl.textContent = metaText;
            inner.appendChild(metaEl);
        }

        var hintEl = document.createElement('div');
        hintEl.className = 'yt-aic2-watch__hint';
        hintEl.textContent = tr('yt_aic2_audio_hint', 'Для смены озвучки или субтитров откройте ⚙ внутри плеера');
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
        if (typeof Lampa.Search.addSource === 'function' && !Lampa.Search.addSource.__ytAic2) {
            var orig = Lampa.Search.addSource;
            var wrapped = function (source) {
                normalize(source);
                return orig.apply(this, arguments);
            };
            wrapped.__ytAic2 = true;
            Lampa.Search.addSource = wrapped;
        }
    }

    function addSearchSource() {
        installSearchProtection();
        if (!window.Lampa || !Lampa.Search || !Lampa.Search.addSource) return;
        var title = tr('yt_aic2_title', MENU_TITLE);
        var reqSeq = 0;
        var lastResults = [];

        Lampa.Search.addSource({
            title: title,
            params: {
                save: true,
                lazy: true,
                start_typing: tr('yt_aic2_search_hint', 'Поиск ИИ-фильмов на YouTube'),
                nofound: tr('yt_aic2_search_empty', 'Ничего не найдено')
            },
            search: function (params, oncomplite) {
                var q = trimStr(params && params.query ? String(params.query) : '');
                var id = ++reqSeq;
                if (!q) return oncomplite([]);
                fetchSearchQuery(q, false, function (err, cards) {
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

    function addMenu() {
        var title = tr('yt_aic2_title', MENU_TITLE);
        var sort = storageGet('menu_sort', []);
        if (!Array.isArray(sort)) sort = [];
        if (sort.indexOf(title) < 0) {
            sort.push(title);
            storageSet('menu_sort', sort);
        }
        Lampa.Menu.addButton(ICON_MENU, title, openCatalog);
    }

    function addSettings() {
        if (!window.Lampa || !Lampa.SettingsApi) return;
        Lampa.SettingsApi.addComponent({
            component: 'yt_aicinema2',
            name: tr('yt_aic2_title', MENU_TITLE),
            icon: ICON_MENU
        });
        Lampa.SettingsApi.addParam({
            component: 'yt_aicinema2',
            param: {
                name: 'yt_aicinema2_filter_mode',
                type: 'select',
                values: {
                    strict: tr('yt_aic2_set_filter_strict', 'Строгий'),
                    wide: tr('yt_aic2_set_filter_wide', 'Широкий')
                },
                default: 'strict'
            },
            field: {
                name: tr('yt_aic2_set_filter_name', 'Режим отбора'),
                description: tr('yt_aic2_set_filter_descr', 'Строгий: приоритет проверенным студиям и высокому качеству. Широкий: больше результатов')
            }
        });
        Lampa.SettingsApi.addParam({
            component: 'yt_aicinema2',
            param: {
                name: 'yt_aicinema2_prebuf',
                type: 'select',
                values: {
                    '0': tr('yt_aic2_set_prebuf_0', 'Выкл (0 сек)'),
                    '5': tr('yt_aic2_set_prebuf_5', '5 сек'),
                    '8': tr('yt_aic2_set_prebuf_8', '8 сек')
                },
                default: '5'
            },
            field: {
                name: tr('yt_aic2_set_prebuf_name', 'Предбуферизация старта'),
                description: tr('yt_aic2_set_prebuf_descr', 'Сколько секунд буфера накопить перед стартом воспроизведения во встроенном оверлее YouTube')
            }
        });
        Lampa.SettingsApi.addParam({
            component: 'yt_aicinema2',
            param: {
                name: 'yt_aicinema2_subtitle_lang',
                type: 'select',
                values: {
                    auto: tr('yt_aic2_set_sub_auto', 'Авто (язык Lampa)'),
                    ru: tr('yt_aic2_set_sub_ru', 'Русский (RU)'),
                    uk: tr('yt_aic2_set_sub_uk', 'Украинский (UK)'),
                    be: tr('yt_aic2_set_sub_be', 'Белорусский (BE)'),
                    en: tr('yt_aic2_set_sub_en', 'Английский (EN)'),
                    off: tr('yt_aic2_set_sub_off', 'Выкл')
                },
                default: 'auto'
            },
            field: {
                name: tr('yt_aic2_set_sub_name', 'Язык субтитров'),
                description: tr('yt_aic2_set_sub_descr', 'Авто: язык интерфейса Lampa (для музыкальных клипов субтитры выключены по умолчанию)')
            }
        });
        Lampa.SettingsApi.addParam({
            component: 'yt_aicinema2',
            param: {
                name: 'yt_aicinema2_ytdlp_server',
                type: 'input',
                values: '',
                default: ''
            },
            field: {
                name: tr('yt_aic2_set_ytdlp_name', 'Сервер yt-dlp (для внешнего плеера)'),
                description: tr('yt_aic2_set_ytdlp_descr', 'Опционально: URL (например http://192.168.1.x:8765), используется только если в Настройки → Плеер выбран внешний плеер')
            }
        });
        if (!isTvOrAndroid()) {
            Lampa.SettingsApi.addParam({
                component: 'yt_aicinema2',
                param: {
                    name: 'yt_aicinema2_proxy',
                    type: 'input',
                    values: '',
                    default: ''
                },
                field: {
                    name: tr('yt_aic2_set_proxy_name', 'CORS-прокси (для Web)'),
                    description: tr('yt_aic2_set_proxy_descr', 'Используется только в браузере; на Android TV запросы идут напрямую')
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

        Lampa.Component.add('yt_aicinema2_main', CatalogPage);
        Lampa.Component.add('yt_aicinema2_section', SectionPage);
        Lampa.Component.add('yt_aicinema2_search', SearchPage);
        Lampa.Component.add('yt_aicinema2_watch', WatchPage);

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

    window.__yt_aicinema2_adapter = {
        version: PLUGIN_VERSION,
        svc: SVC_NAME,
        parseDurationText: parseDurationText,
        parseViewCount: parseViewCount,
        parsePublishedAgeDays: parsePublishedAgeDays,
        normalizeTitle: normalizeTitle,
        isShortItem: isShortItem,
        isHiddenMinimalBlocked: isHiddenMinimalBlocked,
        isExcludedTechno: isExcludedTechno,
        applyCaptions: applyCaptions,
        isSlopOrTutorial: isSlopOrTutorial,
        scoreCandidate: scoreCandidate,
        filterAndScoreShelf: filterAndScoreShelf,
        dedupeCards: dedupeCards,
        getLampaLang: getLampaLang,
        getTargetAudioLangs: getTargetAudioLangs,
        resolveSubtitleConfig: resolveSubtitleConfig,
        getGlobalPlayerSetting: getGlobalPlayerSetting,
        isInnerPlayerSetting: isInnerPlayerSetting,
        getYtDlpServer: getYtDlpServer,
        getSettingPrebuf: getSettingPrebuf,
        getSettingSubtitleLang: getSettingSubtitleLang,
        getSettingFilterMode: getSettingFilterMode,
        isValidHttpUrl: isValidHttpUrl,
        isSafeKey: isSafeKey,
        safeJsonParse: safeJsonParse,
        isPrivateOrLocalHost: isPrivateOrLocalHost,
        isAllowedHost: isAllowedHost,
        buildYoutubePlayItem: buildYoutubePlayItem,
        playYoutubeNative: playYoutubeNative,
        openCleanYtPlayer: openCleanYtPlayer,
        openVideo: openVideo,
        getRecentList: getRecentList,
        saveRecentCard: saveRecentCard,
        getDynamicWhitelist: getDynamicWhitelist,
        recordDynamicWhitelistHit: recordDynamicWhitelistHit,
        extractYtInitialData: extractYtInitialData,
        xhrGetText: xhrGetText,
        ytSearchPage: ytSearchPage,
        parseInnertubeSearch: parseInnertubeSearch,
        SHELVES: SHELVES,
        WL_STUDIOS: WL_STUDIOS,
        WL_FESTIVALS: WL_FESTIVALS
    };

    try { installSearchProtection(); } catch (e) {}
    start();
})();
