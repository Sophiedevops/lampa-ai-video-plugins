# 🎬 Lampa AI & Video Plugins

<p align="center">
  <a href="https://github.com/Sophiedevops/lampa-ai-video-plugins"><img src="https://img.shields.io/badge/Lampa-Plugin-blue?style=flat-square" alt="Lampa Plugin"></a>
  <img src="https://img.shields.io/badge/ES5-Strict-ff69b4?style=flat-square" alt="ES5 Strict">
  <img src="https://img.shields.io/badge/Platform-Smart%20TV%20%7C%20Android%20TV%20%7C%20Web-success?style=flat-square" alt="Platform">
  <img src="https://img.shields.io/badge/Languages-ru%20%7C%20uk%20%7C%20en%20%7C%20be-orange?style=flat-square" alt="Languages">
  <img src="https://img.shields.io/badge/Category-AI%20Video-722ED1?style=flat-square" alt="AI Video">
</p>

Набор из **7 ES5-плагинов** для медиацентра [Lampa](https://github.com/yumata/lampa) (**Android TV / Smart TV / Desktop Web / Vimu**), построенных по единой безопасной архитектуре `vkvideo.js`.

## ⚡ Быстрая установка (все 7 плагинов)

| Плагин | Описание | Githack CDN (основная) | Statically CDN (резерв) | GitHub Raw |
| :--- | :--- | :--- | :--- | :--- |
| `bilibili.js` | Bilibili (720p MP4) | `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/bilibili.js` | `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/bilibili.js` | `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/bilibili.js` |
| `dailymotion.js` | Dailymotion (HLS 1080p) | `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/dailymotion.js` | `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/dailymotion.js` | `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/dailymotion.js` |
| `huangguo.js` | Huangguo Drama 18+ (AI Shorts) | `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/huangguo.js` | `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/huangguo.js` | `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/huangguo.js` |
| `glutv.js` | Glu.tv AI Cinema (`v3.1.1`, защита Screensaver/Wake Lock) | `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/glutv.js` | `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/glutv.js` | `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/glutv.js` |
| `aiscenix.js` | Aiscenix AI (фильмы и сериалы) | `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/aiscenix.js` | `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/aiscenix.js` | `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/aiscenix.js` |
| `aifilmflix.js` | AIFilmFlix (`v2.0.1`, ИИ-кино, защита Screensaver/Wake Lock) | `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/aifilmflix.js` | `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/aifilmflix.js` | `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/aifilmflix.js` |
| `yt_aicinema.js` | AI Cinema YT (`v2.1.0`, каталог YouTube + CDN JSON, 25 полок) | `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/yt_aicinema.js` | `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/yt_aicinema.js` | `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/yt_aicinema.js` |

---

## 📺 `bilibili.js` — Bilibili

![Bilibili](https://img.shields.io/badge/Bilibili-720p%20MP4-00A1D6?style=flat-square)

- Прямые потоки **720p MP4** без авторизации и без преролл-рекламы сайта.
- Приоритетная выборка и сортировка роликов с **русской озвучкой** при языке Lampa `ru / uk / be` (для `en` — оригинальный глобальный каталог).
- **14 тематических полок** (Кино и ТВ, Аниме, Музыка, Игры, Наука, Документальное, Спорт, Авто и др.) + кнопка **«Ещё»** с бесконечным скроллом и антифрод-паузами.

**Ссылки для подключения (3 CDN-варианта):**
- **Вариант 1 (Githack CDN — лучший для обхода блокировок ТВ):**
  `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/bilibili.js`
- **Вариант 2 (Statically CDN — резервный прокси):**
  `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/bilibili.js`
- **Вариант 3 (Прямая ссылка GitHub):**
  `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/bilibili.js`

---

## 🎬 `dailymotion.js` — Dailymotion

![Dailymotion](https://img.shields.io/badge/Dailymotion-HLS%201080p-0066DC?style=flat-square)

- Прямой **HLS fMP4 (до 1080p)** без регистрации и DRM.
- Приоритет `languages=ru` и русской озвучки при языке Lampa `ru / uk / be` (для `en` — глобальный/английский каталог).
- **18 официальных разделов сайта** (Кино и фильмы, ТВ и сериалы, Юмор, Музыка, Спорт, Новости, Игры, Детям, Технологии, Авто, Животные, Путешествия и др.) + кнопка **«Ещё»** (до 1000 видео в разделе с антифрод-паузами).

**Ссылки для подключения (3 CDN-варианта):**
- **Вариант 1 (Githack CDN — лучший для обхода блокировок ТВ):**
  `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/dailymotion.js`
- **Вариант 2 (Statically CDN — резервный прокси):**
  `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/dailymotion.js`
- **Вариант 3 (Прямая ссылка GitHub):**
  `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/dailymotion.js`

---

## 🔥 `huangguo.js` — Huangguo Drama (18+)

![Huangguo Drama](https://img.shields.io/badge/Huangguo%20Drama-18%2B%20AI%20Shorts-FA541C?style=flat-square)

- Короткие вертикальные **ИИ-дорамы (9:16)**, прямые HD MP4 без рекламы (первые 6 серий бесплатно без регистрации).
- Встроенный баннер подтверждения возраста **18+** при первом входе с запоминанием выбора в памяти (при отказе — возврат на главный экран).
- Разделы: Витрина, Русская библиотека (`/ru/library/`), Новинки, Китайские дорамы, Полные карточки (ZH / оригинал) + серверный поиск и кнопка **«Ещё»** в каждом ряду.

**Ссылки для подключения (3 CDN-варианта):**
- **Вариант 1 (Githack CDN — лучший для обхода блокировок ТВ):**
  `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/huangguo.js`
- **Вариант 2 (Statically CDN — резервный прокси):**
  `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/huangguo.js`
- **Вариант 3 (Прямая ссылка GitHub):**
  `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/huangguo.js`

---

## 🤖 `glutv.js` — Glu.tv AI Cinema

![Glu.tv AI](https://img.shields.io/badge/Glu.tv-AI%20Cinema-722ED1?style=flat-square)

- Кураторский каталог полностью **ИИ-сгенерированных фильмов**, короткометражек и фестивального ИИ-кино (**21 официальный раздел сайта**, включая `Новинки`, `Романтика`, `POV`, `Спорт`, `Реклама`, `ASMR`, `Анимация`, `Музыкальные клипы`).
- Поддержка всех **4 языков Lampa (`ru / uk / be / en`)**, цветные бейджи аудиодорожек (`RU / EN`, `VISUAL`, `EN`).
- Упрощённые настройки на Android/ТВ (убраны лишние пустые поля `undefined`, режим `direct` по умолчанию; `CORS-прокси` отображается только в Desktop Web).
- Адаптивное окно просмотра (`58vh` на мобильных и вертикальных экранах, чтобы в меню `⚙` сразу был виден пункт **«Звуковая дорожка»** без прокрутки), честная индикация доступных озвучек (`Озвучки: N (в ⚙ плеера)`) с подсказкой и поддержка опционального внешнего HLS/Gateway-резолвера (`glutv_hls_api` / `glutv_gateway_api`).
- **Защита от сна и скринсейвера (`v3.1.1`):** во время воспроизведения во встроенном YouTube-оверлее и `WatchPage` автоматически блокируются `Lampa.Screensaver` и гашение экрана смартфона (`Screen Wake Lock API`), с гарантированным восстановлением при закрытии видео.

**Ссылки для подключения (3 CDN-варианта):**
- **Вариант 1 (Githack CDN — лучший для обхода блокировок ТВ):**
  `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/glutv.js`
- **Вариант 2 (Statically CDN — резервный прокси):**
  `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/glutv.js`
- **Вариант 3 (Прямая ссылка GitHub):**
  `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/glutv.js`

---

## ✨ `aiscenix.js` — Aiscenix AI

![Aiscenix AI](https://img.shields.io/badge/Aiscenix-AI%20Films%20%26%20Series-1890FF?style=flat-square)

- Бесплатные **ИИ-фильмы, сериалы и короткометражки** с платформы [aiscenix.com](https://aiscenix.com/) без регистрации (прямые **signed MP4 / MOV** потоки в плеере Lampa, выбор эпизодов для сериалов).
- Полки каталога: **Поиск**, **Недавно просмотренное**, **Новинки / Все видео**, **Популярное на Aiscenix**, **ИИ-короткометражки**, **Полнометражные ИИ-фильмы**, **ИИ-сериалы (бесплатные серии)** и **18 жанровых подборок** (Sci-Fi, Анимация, Драма, Фэнтези, Триллер, Экшен, Военное, Семейное, Документальное, Ужасы и др.).
- Поддержка всех **4 языков Lampa (`ru / uk / be / en`)**, нативный транспорт `Lampa.Reguest().native()` на Android TV / Smart TV (и опциональный CORS-прокси в настройках для Desktop Web).

**Ссылки для подключения (3 CDN-варианта):**
- **Вариант 1 (Githack CDN — лучший для обхода блокировок ТВ):**
  `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/aiscenix.js`
- **Вариант 2 (Statically CDN — резервный прокси):**
  `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/aiscenix.js`
- **Вариант 3 (Прямая ссылка GitHub):**
  `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/aiscenix.js`

---

## 🎥 `aifilmflix.js` — AIFilmFlix

![AIFilmFlix](https://img.shields.io/badge/AIFilmFlix-AI%20Films%20%26%20Series-13C2C2?style=flat-square)

- Бесплатные **ИИ-фильмы, сериалы и короткометражки** с платформы [aifilmflix.com](https://aifilmflix.com/) без регистрации (воспроизведение прямо в плеере Lampa).
- Полки каталога: **Главная** (полки), **17 жанров**, **Сериалы** (выбор серии и плейлист `Lampa.Player.playlist`), **Авторы**, **Новинки** и **Поиск** (с подсказкой ввода латиницей); вертикальные ролики **9:16** скрыты по умолчанию.
- **Адаптивный профиль устройства (`Авто`):**
  - 🪶 **Бережный режим (Low-RAM)** — для старых Smart TV / **LG webOS 2013**: H.264/AAC до `720p`, постеры `mqdefault.jpg`, лимит `12` карточек на полку, очистка кэша, DOM и `iframe` при выходе.
  - 🚀 **Полный режим** — без ограничений для современных Android TV и ПК: AV1 / VP9 / H.264 до `4K 2160p`, постеры `hqdefault.jpg`, `15` карточек на полку.
- **Воспроизведение:** YouTube Innertube `IOS` / `ANDROID` + DASH MPD с автоподбором аудио и VTT-субтитров, Vimeo / Upload, встроенный `WatchPage` `iframe`-фолбэк, изолированная история просмотра `aif_recent_v1`.
- **Защита от сна и скринсейвера (`v2.0.1`):** во время воспроизведения во встроенном YouTube-оверлее и `WatchPage` автоматически отключается `Lampa.Screensaver` и удерживается экран смартфона активным (`Screen Wake Lock API`), с корректным снятием на паузе/закрытии.

**Ссылки для подключения (3 CDN-варианта):**
- **Вариант 1 (Githack CDN — лучший для обхода блокировок ТВ):**
  `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/aifilmflix.js`
- **Вариант 2 (Statically CDN — резервный прокси):**
  `https://cdn.statically.io/gh/Sophiedevops/lampa-ai-video-plugins@main/aifilmflix.js`
- **Вариант 3 (Прямая ссылка GitHub):**
  `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/aifilmflix.js`

---

## 🌟 `yt_aicinema.js` — AI Cinema YT (`v2.1.0`)

![AI Cinema YT](https://img.shields.io/badge/AI%20Cinema%20YT-v2.1.0%20%7C%20Direct%20YouTube-E62117?style=flat-square)

- Прямой каталог качественного **ИИ-кино, анимации и музыкальных ИИ-клипов с YouTube** без сторонних сайтов-агрегаторов.
- **25 тематических полок:** Фестивали и студии, Топ ИИ-кино, Новинки, Короткометражки (4.5+ мин), Полные фильмы (10+ мин), **Музыка (3 полки: «Музыка», Электроника, Female Vocal Trance)** и **17 жанров** (Sci-Fi, Стимпанк, Киберпанк, Фэнтези, Анимация отдельно от Аниме, ASMR / Без слов, Ужасы и мистика, Триллер / Нуар, Драма, Экшен, Исторические и эпос, Космос и документальное, Комедия, Постапокалипсис и катастрофы, Романтика и мелодрама, Приключения и вестерн).
- **Удобный интерфейс:** в шапке оставлена **только кнопка «Поиск»**, на всех полках справа сразу отображается кнопка **«Еще»**, а под каждой карточкой выводятся 2-строчное описание и метаданные (строго через `textContent`, без XSS).
- **Быстрый старт (~0.8 с) через статический каталог CDN:** плагин загружает `yt_aicinema_catalog.json` (jsDelivr + `raw.githubusercontent.com` fallback, кэш 2 ч), который ежедневно обновляется через GitHub Actions (`update-yt-aicinema-catalog.yml`, `scripts/build_yt_aicinema_catalog.py`) по YouTube Atom RSS проверенных студий и Invidious с гейтом чистоты канала **≥ 85% ИИ-контента**.
- **Precision-First отбор ИИ-контента:** жёсткий шлюз происхождения (`hasStrongAiProvenance`: генераторы Sora/Kling/Runway/Veo/Seedance/Higgsfield/Midjourney и др., формулы создания, технические подписи `Prompt:/Seed:`, верифицированные каналы), отсев обучалок, обзоров, научных конференций, панелей, обычных фильмов *про* ИИ, YouTube Shorts, плюс автоматический динамический чёрный список спам-каналов.
- **Глубокий скролл 1000+ карточек и `UULF`/`PL` browse:** потоковый курсор по расширенным генератор-запросам (`continuation` на TV / Invidious `?page=1..8` в Web) + клиентский обход лент каналов `VLUULF...` (без Shorts) и плейлистов `VLPL...`.
- **Чистый YouTube-оверлей, субтитры и защита от сна:** управление с тач-экрана и пульта ТВ, предбуфер старта (`0 / 5 / 8 с`), честный индикатор `CC` для всех 4 языков Lampa (`ru / uk / be / en`), блокировка `Lampa.Screensaver` и гашения экрана смартфона (`Screen Wake Lock API`) во время просмотра, изолированная история `yt_aic_recent_v1`.
- **Архив предыдущей версии:** прежняя версия `v1.0.0` сохранена в репозитории под именем `yt_aicinema_old.js`.

**Ссылки для подключения (3 CDN-варианта):**
- **Вариант 1 (jsDelivr CDN — рекомендуемая):**
  `https://cdn.jsdelivr.net/gh/Sophiedevops/lampa-ai-video-plugins@main/yt_aicinema.js`
- **Вариант 2 (Githack CDN):**
  `https://raw.githack.com/Sophiedevops/lampa-ai-video-plugins/main/yt_aicinema.js`
- **Вариант 3 (Прямая ссылка GitHub):**
  `https://raw.githubusercontent.com/Sophiedevops/lampa-ai-video-plugins/main/yt_aicinema.js`

---

## 🔐 Нативный транспорт и безопасность

- 🛡️ **Android TV / Smart TV:** запросы идут через нативный HTTP-транспорт (`Lampa.Reguest().native()`) без `jsonp` и без `eval`.
- 🔒 **Защита от XSS и инъекций:** строгое экранирование и санитизация метаданных (`esc()` / `stripHtml()` / `sanitizeText()`), валидация ссылок (`safeHttpUrl()`), белый список доменов (`isAllowedHost`), лимит размера ответа (`1 МБ`) и `sandbox` для резервных `iframe`.
- 🕓 **Изолированная история просмотра:** карточки всех 7 плагинов не засоряют общую историю Lampa — у каждого плагина своя полка **«Недавно просмотренное»**.
- ⚙️ **Строгий ES5:** полная совместимость со старыми WebView (включая Android 7.x).
- 🔇 **Субтитры по умолчанию отключены** (`subtitles: []` + отключение `textTracks`), антифрод-паузы при скролле.
- 📌 **Аккуратное меню:** все плагины добавляются в конец основного списка (выше «Настройки» / «Консоль»).

---

## 🚀 Быстрый старт (установка в Lampa)

1. Откройте в Lampa: **Настройки ⚙️ → Расширения**
2. Нажмите **Добавить плагин**
3. Вставьте любую из 3 CDN-ссылок нужного плагина и перезапустите Lampa.
